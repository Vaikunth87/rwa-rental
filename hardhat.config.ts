import hardhatToolboxViemPlugin from "@nomicfoundation/hardhat-toolbox-viem";
import { defineConfig, configVariable } from "hardhat/config";
import { config as dotenvConfig } from "dotenv";

dotenvConfig();

export default defineConfig({
  plugins: [hardhatToolboxViemPlugin],

  solidity: "0.8.24",

  networks: {
    // Simulated mainnet and L2 from the template (kept for completeness)
    hardhatMainnet: {
      type: "edr-simulated",
      chainType: "l1",
    },
    hardhatOp: {
      type: "edr-simulated",
      chainType: "op",
    },
  
    // Local Hardhat node at 127.0.0.1:8545 (what you used before)
    localhost: {
      type: "http",
      url: "http://127.0.0.1:8545",
      chainType: "l1",
    },
  
    // Real Sepolia testnet
    sepolia: {
      type: "http",
      url: configVariable("SEPOLIA_RPC_URL"),
      chainType: "l1",
      accounts: [configVariable("SEPOLIA_PRIVATE_KEY")],
    },
  },
  
});
