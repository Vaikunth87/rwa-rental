import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const RentalPropertyTokenModule = buildModule("RentalPropertyTokenModule", (m) => {
  const name = "Sunset Residency #402";
  const symbol = "SR402";
  const metadataURI = "https://example.com/property/sunset-402.json";
  const initialSupply = 1_000_000n * 10n ** 18n; // 1,000,000 tokens with 18 decimals

  const rentalToken = m.contract("RentalPropertyToken", [
    name,
    symbol,
    metadataURI,
    initialSupply,
  ]);

  return { rentalToken };
});

export default RentalPropertyTokenModule;
