import React from 'react';
import { motion } from 'framer-motion';
import { LiquidityTabType } from '../../types';

interface LiquidityInterfaceProps {
  activeTab: LiquidityTabType;
  setActiveTab: (tab: LiquidityTabType) => void;
  children: React.ReactNode;
  isConnected?: boolean;
}

export const LiquidityInterface: React.FC<LiquidityInterfaceProps> = ({
  activeTab,
  setActiveTab,
  children
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative"
    >
      <div className="glass glow-purple rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl"></div>
        </div>

        {/* Content */}
        <div className="relative z-10">
          <div className="flex flex-col items-center sm:items-start mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white text-center sm:text-left">Liquidity</h2>
            <p className="text-gray-500 text-sm mt-1 text-center sm:text-left">Add or remove liquidity</p>
          </div>

          {/* Tab Selector - Fixed for mobile */}
          <div className="relative glass rounded-2xl p-1 mb-6 w-full">
            <div className="relative flex w-full">
              <motion.div
                className="absolute inset-y-0 gradient-button rounded-xl"
                initial={false}
                animate={{
                  left: activeTab === 'add' ? '0%' : '50%',
                  right: activeTab === 'add' ? '50%' : '0%',
                }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
              <button
                onClick={() => setActiveTab('add')}
                className={`relative z-10 flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl font-medium transition-colors text-center text-sm sm:text-base ${
                  activeTab === 'add' ? 'text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Add Liquidity
              </button>
              <button
                onClick={() => setActiveTab('remove')}
                className={`relative z-10 flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl font-medium transition-colors text-center text-sm sm:text-base ${
                  activeTab === 'remove' ? 'text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Remove Liquidity
              </button>
            </div>
          </div>

          {children}
        </div>
      </div>
    </motion.div>
  );
};