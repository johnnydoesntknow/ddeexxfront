import { Token } from '../types';

export const DEFAULT_TOKENS: Token[] = [
  {
    address: '0x0000000000000000000000000000000000000000',
    symbol: 'OPN',
    name: 'OPNToken',
    decimals: 18,
    logoURI: 'https://i.ibb.co/dN1sMhw/logo.jpg'
  },
  {
    address: process.env.REACT_APP_WETH_ADDRESS || '',
    symbol: 'wOPN',
    name: 'Wrapped OPN',
    decimals: 18,
    logoURI: 'https://i.ibb.co/dN1sMhw/logo.jpg'
  },
  {
    address: '0x27145c93a6c32a51938E5d67033283869208A6CD',
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    logoURI: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png'
  },
    {
    address: '0x9E658306A5B4781200BbA23D3452A4f8063ab126',
    symbol: 'OPNM',
    name: 'OPNmeme',
    decimals: 18,
    logoURI: 'https://i.ibb.co/35GkCNMp/OPNMEME.png'
  },
  {
    address: process.env.REACT_APP_DAI_ADDRESS || '',
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    decimals: 18,
    logoURI: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0x6B175474E89094C44Da98b954EedeAC495271d0F/logo.png'
  }
];