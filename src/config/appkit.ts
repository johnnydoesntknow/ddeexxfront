import { createAppKit } from "@reown/appkit/react";
import { Ethers5Adapter } from "@reown/appkit-adapter-ethers5";

// Define IOPN testnet as a custom network
const iopnTestnet = {
  id: 984,
  name: 'OPN Testnet',
  nativeCurrency: {
    name: 'OPN',
    symbol: 'OPN',
    decimals: 18,
  },
  rpcUrls: {
    default: { http: ['https://val1.iopn.pectra.zeeve.net/'] },
  },
  blockExplorers: {
    default: { 
      name: 'OPN Explorer', 
      url: 'https://explorer.iopn.network' 
    },
  },


  contracts: {
    // Add your deployed contracts here
    router: {
      address: '0x009472E1DE6ECB2b0e0168DC89fD890e2F017E88',
    },
    factory: {
      address: '0x68869E85C1f63b464DaA391a36842b7c63b5c659',
    },
    wOPN: {
      address: '0xfa2852f1aAdF1C89D205d8E812A07f264b37b8e8',
    },
  },
  testnet: true,
};

// 1. Get projectId from Reown Cloud
const projectId = "1b447b084c1a2827ef90a0686320bb11";

// 2. Create metadata
const metadata = {
  name: "OPNswap",
  description: "Decentralized Exchange on OPN Chain",
  url: "https://opnswap.netlify.app/", // Replace with your actual domain
  icons: ["https://i.ibb.co/dN1sMhw/logo.jpg"], // Replace with your actual logo
};

// 3. Create the AppKit instance
createAppKit({
  adapters: [new Ethers5Adapter()],
  metadata: metadata,
  networks: [iopnTestnet],
  projectId,
 
  features: {
    analytics: true,
  },
  defaultNetwork: iopnTestnet, // Set IOPN as default network
});

// Export the contract addresses for easy access
export const CONTRACTS = {
  ROUTER: '0x009472E1DE6ECB2b0e0168DC89fD890e2F017E88',
  FACTORY: '0x68869E85C1f63b464DaA391a36842b7c63b5c659',
  WETH: '0xfa2852f1aAdF1C89D205d8E812A07f264b37b8e8',
  USDC: '0x27145c93a6c32a51938E5d67033283869208A6CD',
  DAI: '0xba157491DE532B6B299082D9A4FD70AB2C948aEc',
};


