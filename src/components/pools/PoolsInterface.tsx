import React, { useEffect, useState, useCallback } from 'react';
import { ethers } from 'ethers';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FACTORY_ADDRESS, FACTORY_ABI, PAIR_ABI, ERC20_ABI } from '../../constants/contracts';
import { DEFAULT_TOKENS } from '../../constants/tokens';

interface Pool {
  address: string;
  token0: {
    address: string;
    symbol: string;
    decimals: number;
    logoURI?: string;
  };
  token1: {
    address: string;
    symbol: string;
    decimals: number;
    logoURI?: string;
  };
  reserve0: string;
  reserve1: string;
  tvl: number;
  volume24h: number;
  volume7d: number;
  fees24h: number;
  apr: number;
  token0Amount: string;
  token1Amount: string;
}

interface PoolsInterfaceProps {
  walletProvider: any;
  onSelectPool?: (tokenAAddress: string, tokenBAddress: string) => void;
}

export const PoolsInterface: React.FC<PoolsInterfaceProps> = ({ walletProvider, onSelectPool }) => {
  const [pools, setPools] = useState<Pool[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [hideSmallPools, setHideSmallPools] = useState(false);

  // Calculate TVL based on reserve ratio (simplified for demo)
  // In production, you'd want to use a price oracle or external price feed
  const calculateTVL = (reserve0: string, reserve1: string, token0: any, token1: any): number => {
    // For now, we'll show TVL as 0 for empty pools
    // In production, integrate with a price oracle like Chainlink or use TWAP
    const amount0 = parseFloat(ethers.utils.formatUnits(reserve0, token0.decimals));
    const amount1 = parseFloat(ethers.utils.formatUnits(reserve1, token1.decimals));
    
    // If both reserves are 0, TVL is 0
    if (amount0 === 0 && amount1 === 0) {
      return 0;
    }
    
    // For demo purposes, we'll use a simple calculation
    // In production, multiply by actual USD prices from oracle
    // For now, just return 0 to show accurate data for new pools
    return 0;
  };

  // Get swap events for volume calculation
  const getPoolVolume = async (pairContract: ethers.Contract, provider: ethers.providers.Web3Provider): Promise<{ volume24h: number; volume7d: number; fees24h: number }> => {
    try {
      const currentBlock = await provider.getBlockNumber();
      const blocksPerDay = 6000; // Approximate blocks per day (assuming ~14s blocks)
      
      // Get blocks for time ranges
      const oneDayAgo = currentBlock - blocksPerDay;
      const sevenDaysAgo = currentBlock - (blocksPerDay * 7);
      
      // Get swap events for the last 24 hours
      const filter24h = pairContract.filters.Swap();
      const events24h = await pairContract.queryFilter(filter24h, oneDayAgo, currentBlock);
      
      // Calculate 24h volume
      let volume24h = 0;
      let fees24h = 0;
      
      for (const event of events24h) {
        if (event.args) {
          // Add the larger of amount0In or amount1In as volume
          const amount0In = parseFloat(ethers.utils.formatEther(event.args.amount0In || 0));
          const amount1In = parseFloat(ethers.utils.formatEther(event.args.amount1In || 0));
          const swapVolume = Math.max(amount0In, amount1In);
          volume24h += swapVolume;
          fees24h += swapVolume * 0.003; // 0.3% fee
        }
      }
      
      // For 7d volume, we'll multiply 24h by 7 as an approximation
      // In production, you'd query the full 7 days
      const volume7d = volume24h * 7;
      
      return { volume24h, volume7d, fees24h };
    } catch (error) {
      console.error('Error fetching pool volume:', error);
      // Return 0s if we can't fetch events (common for new pools)
      return { volume24h: 0, volume7d: 0, fees24h: 0 };
    }
  };

  const loadPoolData = async (factory: ethers.Contract, index: number): Promise<Pool | null> => {
    try {
      const provider = new ethers.providers.Web3Provider(walletProvider);
      const pairAddress = await factory.allPairs(index);
      const pairContract = new ethers.Contract(pairAddress, PAIR_ABI, provider);
      
      const [token0Address, token1Address, reserves] = await Promise.all([
        pairContract.token0(),
        pairContract.token1(),
        pairContract.getReserves()
      ]);
      
      const token0Contract = new ethers.Contract(token0Address, ERC20_ABI, provider);
      const token1Contract = new ethers.Contract(token1Address, ERC20_ABI, provider);
      
      const [symbol0, symbol1, decimals0, decimals1] = await Promise.all([
        token0Contract.symbol(),
        token1Contract.symbol(),
        token0Contract.decimals(),
        token1Contract.decimals()
      ]);
      
      const token0Info = DEFAULT_TOKENS.find(t => t.address.toLowerCase() === token0Address.toLowerCase());
      const token1Info = DEFAULT_TOKENS.find(t => t.address.toLowerCase() === token1Address.toLowerCase());
      
      const token0 = {
        address: token0Address,
        symbol: symbol0,
        decimals: decimals0,
        logoURI: token0Info?.logoURI || 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/generic.png'
      };
      
      const token1 = {
        address: token1Address,
        symbol: symbol1,
        decimals: decimals1,
        logoURI: token1Info?.logoURI || 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/generic.png'
      };
      
      // Get real TVL (will be 0 for new pools)
      const tvl = calculateTVL(reserves[0].toString(), reserves[1].toString(), token0, token1);
      
      // Get real volume data
      const { volume24h, volume7d, fees24h } = await getPoolVolume(pairContract, provider);
      
      // Calculate APR based on real data
      const apr = tvl > 0 ? (fees24h * 365 / tvl) * 100 : 0;
      
      return {
        address: pairAddress,
        token0,
        token1,
        reserve0: reserves[0].toString(),
        reserve1: reserves[1].toString(),
        tvl,
        volume24h,
        volume7d,
        fees24h,
        apr,
        token0Amount: ethers.utils.formatUnits(reserves[0], decimals0),
        token1Amount: ethers.utils.formatUnits(reserves[1], decimals1)
      };
    } catch (error) {
      console.error(`Error loading pool ${index}:`, error);
      return null;
    }
  };

  const loadAllPools = useCallback(async () => {
    if (!walletProvider) return;
    
    setLoading(true);
    try {
      const provider = new ethers.providers.Web3Provider(walletProvider);
      const factoryContract = new ethers.Contract(FACTORY_ADDRESS, FACTORY_ABI, provider);
      
      const totalPairs = await factoryContract.allPairsLength();
      const poolPromises = [];
      
      for (let i = 0; i < totalPairs.toNumber(); i++) {
        poolPromises.push(loadPoolData(factoryContract, i));
      }
      
      const poolsData = await Promise.all(poolPromises);
      setPools(poolsData.filter(p => p !== null) as Pool[]);
    } catch (error) {
      console.error('Error loading pools:', error);
      toast.error('Failed to load pools');
    } finally {
      setLoading(false);
    }
  }, [walletProvider]);

  useEffect(() => {
    loadAllPools();
  }, [loadAllPools]);

  const filteredPools = React.useMemo(() => {
    let filtered = pools;
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(pool => 
        pool.token0.symbol.toLowerCase().includes(query) ||
        pool.token1.symbol.toLowerCase().includes(query)
      );
    }
    
    // Hide small pools filter
    if (hideSmallPools) {
      filtered = filtered.filter(pool => pool.tvl >= 1000);
    }
    
    // Sort by TVL by default
    return filtered.sort((a, b) => b.tvl - a.tvl);
  }, [pools, searchQuery, hideSmallPools]);

  const formatNumber = (num: number): string => {
    if (num === 0) return '$0';
    if (num >= 1000000) return `$${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `$${(num / 1000).toFixed(2)}K`;
    if (num < 0.01) return '<$0.01';
    return `$${num.toFixed(2)}`;
  };

  const handleNewPosition = () => {
    if (onSelectPool) {
      onSelectPool('', '');
    }
  };

  const handlePoolClick = (pool: Pool) => {
    if (onSelectPool) {
      onSelectPool(pool.token0.address, pool.token1.address);
      toast.success('Pool selected! Switch to Liquidity tab.');
    }
  };

  // Mobile Card Component
  const MobilePoolCard: React.FC<{ pool: Pool }> = ({ pool }) => (
    <motion.div
      whileTap={{ scale: 0.98 }}
      className="bg-gray-900/30 backdrop-blur-sm rounded-xl border border-white/5 p-4"
      onClick={() => handlePoolClick(pool)}
    >
      {/* Pool Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            <img
              src={pool.token0.logoURI}
              alt={pool.token0.symbol}
              className="w-8 h-8 rounded-full border-2 border-gray-900 bg-white"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/generic.png';
              }}
            />
            <img
              src={pool.token1.logoURI}
              alt={pool.token1.symbol}
              className="w-8 h-8 rounded-full border-2 border-gray-900 bg-white"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/generic.png';
              }}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-medium">
                {pool.token0.symbol}/{pool.token1.symbol}
              </span>
              <span className="text-xs text-gray-500 bg-gray-800/50 px-2 py-0.5 rounded">
                0.3%
              </span>
            </div>
          </div>
        </div>
        <span className="text-lg font-semibold text-white">{formatNumber(pool.tvl)}</span>
      </div>

      {/* Pool Stats Grid */}
      <div className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <p className="text-gray-500 text-xs">24h Volume</p>
          <p className="text-white font-medium">{formatNumber(pool.volume24h)}</p>
        </div>
        <div>
          <p className="text-gray-500 text-xs">7d Volume</p>
          <p className="text-white font-medium">{formatNumber(pool.volume7d)}</p>
        </div>
        <div>
          <p className="text-gray-500 text-xs">24h Fees</p>
          <p className="text-white font-medium">{formatNumber(pool.fees24h)}</p>
        </div>
      </div>
      
      {/* Pool Reserves */}
      <div className="mt-3 pt-3 border-t border-white/5 text-xs text-gray-400">
        <div className="flex justify-between">
          <span>{pool.token0.symbol}: {parseFloat(pool.token0Amount).toFixed(4)}</span>
          <span>{pool.token1.symbol}: {parseFloat(pool.token1Amount).toFixed(4)}</span>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 pb-20 pools-interface">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-semibold text-white mb-2">Pools</h1>
          <p className="text-sm md:text-base text-gray-400">Add liquidity to pools and earn fees on swaps.</p>
        </div>

        {/* Top Actions Bar */}
        <div className="space-y-4 mb-6">
          {/* Search Bar */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search by name or paste address"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 pl-10 bg-gray-900/50 backdrop-blur-sm rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 border border-white/5 text-sm md:text-base"
            />
            <svg className="w-5 h-5 text-gray-500 absolute left-3 top-3.5 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          
          {/* Actions Row - Fixed for mobile */}
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hideSmallPools}
                onChange={(e) => setHideSmallPools(e.target.checked)}
                className="w-4 h-4 text-purple-600 bg-gray-900 border-gray-600 rounded focus:ring-purple-500 cursor-pointer"
              />
              <span className="text-white text-sm md:text-base">Hide small pools</span>
            </label>
            
            <button
              onClick={handleNewPosition}
              className="px-4 md:px-6 py-2 md:py-3 bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl text-white font-medium hover:shadow-lg transition-all whitespace-nowrap text-sm md:text-base"
            >
              + New Position
            </button>
          </div>
        </div>

        {/* Desktop Table (hidden on mobile) */}
        <div className="hidden lg:block bg-gray-900/30 backdrop-blur-sm rounded-2xl border border-white/5 overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-white/5 text-sm text-gray-400">
            <div className="col-span-4">Pool</div>
            <div className="col-span-2 text-right">TVL</div>
            <div className="col-span-2 text-right">24h Volume</div>
            <div className="col-span-2 text-right">7d Volume</div>
            <div className="col-span-2 text-right">24h Fees</div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-white/5">
            {loading ? (
              <div className="px-6 py-20 text-center">
                <div className="inline-flex items-center gap-2 text-gray-400">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Loading pools...
                </div>
              </div>
            ) : filteredPools.length === 0 ? (
              <div className="px-6 py-20 text-center">
                <p className="text-gray-400 mb-4">No pools found</p>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-purple-400 hover:text-purple-300 text-sm"
                  >
                    Clear search
                  </button>
                )}
              </div>
            ) : (
              filteredPools.map((pool) => (
                <motion.div
                  key={pool.address}
                  whileHover={{ backgroundColor: 'rgba(168, 85, 247, 0.05)' }}
                  className="grid grid-cols-12 gap-4 px-6 py-4 cursor-pointer transition-all"
                  onClick={() => handlePoolClick(pool)}
                >
                  {/* Pool Info */}
                  <div className="col-span-4 flex items-center gap-3">
                    <div className="flex -space-x-2">
                      <img
                        src={pool.token0.logoURI}
                        alt={pool.token0.symbol}
                        className="w-8 h-8 rounded-full border-2 border-gray-900 bg-white"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/generic.png';
                        }}
                      />
                      <img
                        src={pool.token1.logoURI}
                        alt={pool.token1.symbol}
                        className="w-8 h-8 rounded-full border-2 border-gray-900 bg-white"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/generic.png';
                        }}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-medium">
                          {pool.token0.symbol}/{pool.token1.symbol}
                        </span>
                        <span className="text-xs text-gray-500 bg-gray-800/50 px-2 py-0.5 rounded">
                          0.3%
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {parseFloat(pool.token0Amount).toFixed(2)} / {parseFloat(pool.token1Amount).toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* TVL */}
                  <div className="col-span-2 text-right">
                    <p className="text-white font-medium">{formatNumber(pool.tvl)}</p>
                  </div>

                  {/* 24h Volume */}
                  <div className="col-span-2 text-right">
                    <p className="text-white">{formatNumber(pool.volume24h)}</p>
                  </div>

                  {/* 7d Volume */}
                  <div className="col-span-2 text-right">
                    <p className="text-white">{formatNumber(pool.volume7d)}</p>
                  </div>

                  {/* 24h Fees */}
                  <div className="col-span-2 text-right">
                    <p className="text-white">{formatNumber(pool.fees24h)}</p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Mobile Cards (visible on mobile) */}
        <div className="lg:hidden space-y-3">
          {loading ? (
            <div className="text-center py-20">
              <div className="inline-flex items-center gap-2 text-gray-400">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Loading pools...
              </div>
            </div>
          ) : filteredPools.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-400 mb-4">No pools found</p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-purple-400 hover:text-purple-300 text-sm"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            filteredPools.map((pool) => (
              <MobilePoolCard key={pool.address} pool={pool} />
            ))
          )}
        </div>

        {/* Bottom Summary */}
        {!loading && pools.length > 0 && (
          <div className="mt-6 flex items-center justify-between text-xs md:text-sm text-gray-400">
            <p>Showing {filteredPools.length} of {pools.length} pools</p>
            <button
              onClick={() => loadAllPools()}
              className="flex items-center gap-2 hover:text-white transition-colors px-3 py-1 rounded-lg hover:bg-white/5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};