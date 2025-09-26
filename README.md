# FHE Health Risk (Builder Track demo)
Private Health Survey / Risk Score dApp using FHEVM (skeleton).

## Structure
- `contracts/` — Hardhat + FHEVM contract skeleton (`HealthRiskFHE.sol`, `deploy.ts`)
- `frontend/` — React + Vite app (`CheckForm.tsx`, TFHE WASM wrapper skeleton)

## Quick Start
### Contracts
```bash
cd contracts
cp .env.example .env
# TODO: fill RPC, PRIVATE_KEY, FHEVM config per docs
pnpm i # or yarn / npm
pnpm hardhat compile
pnpm hardhat run scripts/deploy.ts --network <your-network>
```

### Frontend
```bash
cd frontend
cp .env.example .env
# set VITE_CONTRACT_ADDRESS from deploy output
pnpm i # or yarn / npm
pnpm dev
```

> Note: This is a **skeleton**. Wire actual FHEVM libraries (euint/ebool) and TFHE WASM per Zama docs.
