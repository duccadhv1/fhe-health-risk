# HealthRiskFHE Contract Deployment Guide

## Overview

This guide covers deploying the HealthRiskFHE contract to various networks, including the FHEVM testnet and other Ethereum-compatible networks.

## Prerequisites

1. **Node.js and npm** installed
2. **Private key** with sufficient funds for deployment
3. **Network RPC URLs** configured
4. **Contract compiled** and tested

## Environment Setup

### 1. Configure Environment Variables

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```bash
# FHEVM Network Configuration
FHEVM_RPC_URL=https://devnet.zama.ai
FHEVM_CHAIN_ID=8009

# Private keys (without 0x prefix)
PRIVATE_KEY=your_testnet_private_key_here

# Contract verification
ETHERSCAN_API_KEY=your_etherscan_api_key

# Gas reporting
REPORT_GAS=true
```

### 2. Verify Network Access

Test connection to your target network:

```bash
# Check balance on FHEVM testnet
npx hardhat run scripts/check-balance.ts --network fhevm-testnet
```

## Deployment Process

### 1. Compile Contracts

```bash
npm run compile
```

### 2. Run Tests

Ensure all tests pass before deployment:

```bash
npm test
```

### 3. Deploy to Local Network (Testing)

First, test deployment locally:

```bash
# Start local hardhat network (separate terminal)
npx hardhat node

# Deploy to localhost
npx hardhat run scripts/deploy.ts --network localhost
```

### 4. Deploy to FHEVM Testnet

```bash
npx hardhat run scripts/deploy.ts --network fhevm-testnet
```

### 5. Deploy to Other Networks

```bash
# Deploy to Ethereum Sepolia testnet
npx hardhat run scripts/deploy.ts --network sepolia

# Deploy to FHEVM mainnet (when available)
npx hardhat run scripts/deploy.ts --network fhevm-mainnet
```

## Post-Deployment Verification

### 1. Contract Verification

Verify your contract on the block explorer:

```bash
# Set the deployed contract address
export CONTRACT_ADDRESS=0x1234...

# Verify contract
npx hardhat run scripts/verify.ts --network fhevm-testnet $CONTRACT_ADDRESS
```

### 2. Post-Deployment Testing

Run validation tests against the deployed contract:

```bash
# Set the deployed contract address
export DEPLOYED_CONTRACT_ADDRESS=0x1234...

# Run post-deployment tests
npx hardhat test test/PostDeployment.test.ts --network fhevm-testnet
```

## Deployment Script Features

The deployment script (`scripts/deploy.ts`) performs the following:

1. **Pre-deployment Checks**
   - Verifies deployer account has sufficient funds
   - Checks network connectivity

2. **Contract Deployment**
   - Deploys HealthRiskFHE with default parameters
   - Waits for deployment confirmation

3. **Initial Verification**
   - Checks contract owner is set correctly
   - Verifies initial risk parameters
   - Tests sample health data submission

4. **Logging and Documentation**
   - Logs deployment details
   - Saves deployment information
   - Provides gas usage metrics

## Network Configurations

### FHEVM Testnet
- **RPC URL**: `https://devnet.zama.ai`
- **Chain ID**: `8009`
- **Block Explorer**: TBD
- **Faucet**: Contact Zama for testnet funds

### FHEVM Mainnet (Future)
- **RPC URL**: TBD
- **Chain ID**: `9000`
- **Block Explorer**: TBD

### Fallback Networks (Testing)
- **Sepolia**: Chain ID 11155111
- **Localhost**: Chain ID 31337

## Gas Optimization

### Estimated Gas Costs

Based on our tests:
- **Contract Deployment**: ~1,200,000 gas
- **Health Data Submission**: ~85,000 gas
- **Risk Weight Update**: ~54,000 gas
- **Threshold Update**: ~52,000 gas

### Gas Optimization Tips

1. **Batch Operations**: Submit multiple health records in batches
2. **Parameter Updates**: Group parameter changes together
3. **Network Timing**: Deploy during low-congestion periods

## Troubleshooting

### Common Issues

#### 1. Insufficient Funds
```
Error: insufficient funds for gas * price + value
```
**Solution**: Add more funds to your deployer account

#### 2. Network Connectivity
```
Error: network does not support ENS
```
**Solution**: Check RPC URL and network configuration

#### 3. Contract Verification Fails
```
Error: Contract source code already verified
```
**Solution**: Contract is already verified, no action needed

#### 4. Transaction Timeout
```
Error: timeout of 60000ms exceeded
```
**Solution**: Increase timeout in hardhat config or retry

### Debug Commands

```bash
# Check account balance
npx hardhat run scripts/check-balance.ts --network fhevm-testnet

# Test network connection
npx hardhat console --network fhevm-testnet

# View transaction details
npx hardhat run scripts/get-transaction.ts --network fhevm-testnet <TX_HASH>
```

## Security Considerations

### Before Mainnet Deployment

1. **Audit Smart Contracts**: Have contracts professionally audited
2. **Test Thoroughly**: Run extensive testing on testnets
3. **Key Management**: Use hardware wallets for mainnet deployments
4. **Multi-sig Setup**: Consider multi-signature wallet for admin functions
5. **Emergency Procedures**: Have upgrade/pause mechanisms ready

### Private Key Security

- ⚠️ **Never commit private keys to version control**
- Use environment variables or secure key management
- Consider using hardware wallets for production
- Rotate keys regularly

## Monitoring and Maintenance

### Post-Deployment Monitoring

1. **Contract Events**: Monitor health data submissions
2. **Gas Usage**: Track gas costs over time
3. **Parameter Updates**: Log admin changes
4. **Error Rates**: Monitor failed transactions

### Regular Maintenance

1. **Parameter Tuning**: Update risk weights based on data
2. **Threshold Adjustments**: Refine risk categories
3. **Performance Monitoring**: Track gas efficiency
4. **Security Updates**: Apply upgrades as needed

## Support and Resources

- **Hardhat Documentation**: https://hardhat.org/docs
- **FHEVM Documentation**: https://docs.zama.ai/fhevm
- **OpenZeppelin Contracts**: https://docs.openzeppelin.com/contracts
- **Ethereum Gas Tracker**: https://ethgasstation.info

For issues or questions:
1. Check the troubleshooting section above
2. Review contract tests for examples
3. Consult FHEVM documentation
4. Open an issue in the project repository
