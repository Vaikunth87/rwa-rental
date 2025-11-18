import { useEffect, useState } from "react";
import { ethers } from "ethers";
import "./App.css";

// 🔴 Replace with your localhost contract address (from Ignition)
const CONTRACT_ADDRESS = import.meta.env
  .VITE_CONTRACT_ADDRESS as `0x${string}`;

// 11155111 = Hardhat localhost, 11155111 = Sepolia
const TARGET_CHAIN_ID = 11155111n;

const CONTRACT_ABI = [
  // basic token info
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",

  // metadata
  "function propertyMetadataURI() view returns (string)",

  // admin / mint
  "function mint(address to, uint256 amount)",
  "function pause()",
  "function unpause()",

  // rent distribution
  "function depositRent() payable",
  "function claimRent()",
  "function claimableRent(address) view returns (uint256)",

  // standard transfer
  "function transfer(address to, uint256 amount) returns (bool)",
];

declare global {
  interface Window {
    ethereum?: any;
  }
}

function App() {
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [account, setAccount] = useState<string>("");

  const [tokenName, setTokenName] = useState<string>("");
  const [tokenSymbol, setTokenSymbol] = useState<string>("");
  const [totalSupply, setTotalSupply] = useState<string>("");
  const [myBalance, setMyBalance] = useState<string>("");
  const [metadataURI, setMetadataURI] = useState<string>("");

  const [amountToMint, setAmountToMint] = useState<string>("1000");
  const [mintTo, setMintTo] = useState<string>("");

  const [transferTo, setTransferTo] = useState<string>("");
  const [transferAmount, setTransferAmount] = useState<string>("100");

  const [rentDepositEth, setRentDepositEth] = useState<string>("0.5");
  const [unclaimedRentEth, setUnclaimedRentEth] = useState<string>("0");

  const [status, setStatus] = useState<string>("Not connected");
  const [statusOk, setStatusOk] = useState<boolean>(false);

  const contract = signer
    ? new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer)
    : null;

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("MetaMask not found. Install it first.");
      return;
    }

    try {
      setStatus("Connecting to MetaMask…");
      setStatusOk(false);

      const prov = new ethers.BrowserProvider(window.ethereum);
      await prov.send("eth_requestAccounts", []);

      const network = await prov.getNetwork();

if (network.chainId !== TARGET_CHAIN_ID) {
  alert("Wrong network. Please switch MetaMask to Sepolia (chain 11155111).");
  return;
}


      const signer = await prov.getSigner();
      const addr = await signer.getAddress();

      setProvider(prov);
      setSigner(signer);
      setAccount(addr);
      setStatus("Connected");
      setStatusOk(true);
    } catch (err) {
      console.error(err);
      setStatus("Failed to connect");
      setStatusOk(false);
    }
  };

  const loadTokenInfo = async () => {
    if (!contract || !account) return;

    try {
      setStatus("Loading token info…");
      setStatusOk(false);

      const [name, symbol, total, balance, uri, claimable] = await Promise.all([
        contract.name(),
        contract.symbol(),
        contract.totalSupply(),
        contract.balanceOf(account),
        contract.propertyMetadataURI(),
        contract.claimableRent(account),
      ]);

      setTokenName(name);
      setTokenSymbol(symbol);
      setTotalSupply(ethers.formatUnits(total, 18));
      setMyBalance(ethers.formatUnits(balance, 18));
      setMetadataURI(uri);
      setUnclaimedRentEth(ethers.formatEther(claimable));

      setStatus("Token info loaded");
      setStatusOk(true);
    } catch (err) {
      console.error(err);
      setStatus("Failed to load token info");
      setStatusOk(false);
    }
  };

  const handleMint = async () => {
    if (!contract) return;
    if (!mintTo) {
      alert("Enter a recipient address for minting.");
      return;
    }

    try {
      setStatus("Minting…");
      setStatusOk(false);
      const amount = ethers.parseUnits(amountToMint || "0", 18);
      const tx = await contract.mint(mintTo, amount);
      await tx.wait();
      setStatus("Mint successful");
      setStatusOk(true);
      await loadTokenInfo();
    } catch (err) {
      console.error(err);
      setStatus("Mint failed (see console)");
      setStatusOk(false);
    }
  };

  const handleTransfer = async () => {
    if (!contract) return;
    if (!transferTo) {
      alert("Enter a recipient address to transfer to.");
      return;
    }

    try {
      setStatus("Transferring…");
      setStatusOk(false);
      const amount = ethers.parseUnits(transferAmount || "0", 18);
      const tx = await contract.transfer(transferTo, amount);
      await tx.wait();
      setStatus("Transfer successful");
      setStatusOk(true);
      await loadTokenInfo();
    } catch (err) {
      console.error(err);
      setStatus("Transfer failed (see console)");
      setStatusOk(false);
    }
  };

  const handleDepositRent = async () => {
    if (!contract) return;

    try {
      setStatus("Depositing rent…");
      setStatusOk(false);
      const value = ethers.parseEther(rentDepositEth || "0");
      const tx = await contract.depositRent({ value });
      await tx.wait();
      setStatus("Rent deposited");
      setStatusOk(true);
      await loadTokenInfo();
    } catch (err) {
      console.error(err);
      setStatus("Rent deposit failed");
      setStatusOk(false);
    }
  };

  const handleClaimRent = async () => {
    if (!contract) return;

    try {
      setStatus("Claiming rent…");
      setStatusOk(false);
      const tx = await contract.claimRent();
      await tx.wait();
      setStatus("Rent claimed");
      setStatusOk(true);
      await loadTokenInfo();
    } catch (err) {
      console.error(err);
      setStatus("Claim failed");
      setStatusOk(false);
    }
  };

  useEffect(() => {
    if (contract && account) {
      loadTokenInfo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contract, account]);

  const propertyLabel =
    tokenName || "Sunset Residency #402 (demo property)";

  return (
    <div className="app-shell">
      <div className="app-container">
        <header className="app-header">
          <div>
            <div className="app-title">
              <span className="emoji">🏡</span>
              <span>Rental Property Token </span>
            </div>
            <div className="app-subtitle">
              Fractional ownership + on-chain rental income
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
          <div className="badge-network">
  Sepolia
</div>
            <button className="button-primary" onClick={connectWallet}>
              {account ? "Reconnect Wallet" : "Connect MetaMask"}
            </button>
          </div>
        </header>

        <div
          className={`status-bar ${statusOk ? "" : "status-bad"}`}
          title={account || ""}
        >
          <span className="status-dot" />
          <span>{status}</span>
        </div>

        {account && (
          <div
            style={{
              fontSize: "0.8rem",
              color: "#6b7280",
              marginBottom: "1.1rem",
            }}
          >
            Connected as <code>{account}</code>
          </div>
        )}

        <div className="layout-grid">
          {/* LEFT COLUMN: Property + token info */}
          <section>
            <div className="property-hero">
              <div className="property-name">{propertyLabel}</div>
              <div className="property-line">
                Prime rental unit tokenized into on-chain shares.
              </div>
              <div className="property-stats">
                <div className="property-pill">
                  Token:{" "}
                  <strong>
                    {tokenSymbol || "SR402"} (ERC20, 18 decimals)
                  </strong>
                </div>
                <div className="property-pill">
                  Total Supply:{" "}
                  <strong>
                    {totalSupply || "—"} {tokenSymbol || "SR402"}
                  </strong>
                </div>
                <div className="property-pill">
                  Your Holdings:{" "}
                  <strong>
                    {myBalance || "—"} {tokenSymbol || "SR402"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Token Snapshot</div>
                  <div className="card-caption">
                    Read-only view of the current state on-chain.
                  </div>
                </div>
                <button className="button-ghost" onClick={loadTokenInfo}>
                  Reload token data
                </button>
              </div>

              <div className="kv-row">
                <span className="kv-label">Name</span>
                <span className="kv-value">{tokenName || "—"}</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Symbol</span>
                <span className="kv-value">{tokenSymbol || "—"}</span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Total Supply</span>
                <span className="kv-value">
                  {totalSupply || "—"} {tokenSymbol || ""}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Your Balance</span>
                <span className="kv-value">
                  {myBalance || "—"} {tokenSymbol || ""}
                </span>
              </div>
              <div className="kv-row">
                <span className="kv-label">Metadata URI</span>
                <span className="kv-value" style={{ maxWidth: "60%" }}>
                  {metadataURI ? (
                    <a href={metadataURI} target="_blank" rel="noreferrer">
                      {metadataURI}
                    </a>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: Actions */}
          <section>
            <div className="card" style={{ marginBottom: "0.9rem" }}>
              <div className="card-header">
                <div>
                  <div className="card-title">
                    Mint Shares (Admin / Minter only)
                  </div>
                  <div className="card-caption">
                    Issue new fractions to any wallet (demo only).
                  </div>
                </div>
              </div>
              <p className="helper">
                Only the deployer / MINTER_ROLE can mint. On mainnet this would
                be your SPV / property manager wallet.
              </p>
              <div className="input-row">
                <input
                  className="input-text"
                  placeholder="Recipient address"
                  value={mintTo}
                  onChange={(e) => setMintTo(e.target.value)}
                />
              </div>
              <div className="input-row">
                <input
                  className="input-number"
                  type="number"
                  value={amountToMint}
                  onChange={(e) => setAmountToMint(e.target.value)}
                />
                <button className="button-primary" onClick={handleMint}>
                  Mint tokens
                </button>
              </div>
            </div>

            <div className="card" style={{ marginBottom: "0.9rem" }}>
              <div className="card-header">
                <div>
                  <div className="card-title">Transfer Shares</div>
                  <div className="card-caption">
                    Move tokens between wallets like a secondary sale.
                  </div>
                </div>
              </div>
              <div className="input-row">
                <input
                  className="input-text"
                  placeholder="Recipient address"
                  value={transferTo}
                  onChange={(e) => setTransferTo(e.target.value)}
                />
              </div>
              <div className="input-row">
                <input
                  className="input-number"
                  type="number"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                />
                <button className="button-ghost" onClick={handleTransfer}>
                  Transfer
                </button>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Rent Pool (ETH)</div>
                  <div className="card-caption">
                    Deposit rental income, let holders claim pro-rata.
                  </div>
                </div>
              </div>

              <p className="rent-highlight">
                Unclaimed rent for you: <span>{unclaimedRentEth} ETH</span>
              </p>

              <div className="input-row">
                <input
                  className="input-number"
                  type="number"
                  value={rentDepositEth}
                  onChange={(e) => setRentDepositEth(e.target.value)}
                />
                <button className="button-primary" onClick={handleDepositRent}>
                  Deposit Rent (admin)
                </button>
              </div>

              <button
                className="button-ghost"
                style={{ width: "100%", marginTop: "0.4rem" }}
                onClick={handleClaimRent}
              >
                Claim Rent
              </button>
            </div>
          </section>
        </div>

        <div className="footer-note">
          Demo only – not financial advice, not a real security.
        </div>
      </div>
    </div>
  );
}

export default App;
