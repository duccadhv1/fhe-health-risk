import { ethers, run } from 'hardhat';

interface DeploymentInfo {
  network: string;
  chainId: bigint;
  contractAddress: string;
  deployerAddress: string;
  deploymentTime: string;
  gasUsed: string;
  transactionHash: string;
  blockNumber: number;
}

async function verifyContract(contractAddress: string, constructorArgs: any[] = []) {
  console.log('\n🔍 Starting contract verification...');

  try {
    // Wait a bit before verification to ensure the contract is indexed
    console.log('Waiting 30 seconds for contract to be indexed...');
    await new Promise(resolve => setTimeout(resolve, 30000));

    await run('verify:verify', {
      address: contractAddress,
      constructorArguments: constructorArgs,
    });

    console.log('✅ Contract verified successfully!');
  } catch (error) {
    console.error('❌ Contract verification failed:');
    if (error instanceof Error) {
      if (error.message.includes('Already Verified')) {
        console.log('✅ Contract is already verified!');
      } else {
        console.error(error.message);
        throw error;
      }
    } else {
      console.error('Unknown error occurred during verification');
      throw error;
    }
  }
}

async function main() {
  // Check if we're on a network that supports verification
  const network = await ethers.provider.getNetwork();
  console.log(`Network: ${network.name} (Chain ID: ${network.chainId})`);

  if (network.chainId === 31337n) {
    console.log('⚠️  Cannot verify contracts on local hardhat network');
    return;
  }

  // Get contract address from command line or environment
  const contractAddress = process.env.CONTRACT_ADDRESS || process.argv[2];

  if (!contractAddress) {
    console.error('❌ Contract address is required');
    console.log('Usage: npx hardhat run scripts/verify.ts --network <network> <contract_address>');
    console.log('Or set CONTRACT_ADDRESS environment variable');
    process.exit(1);
  }

  if (!ethers.isAddress(contractAddress)) {
    console.error('❌ Invalid contract address format');
    process.exit(1);
  }

  console.log(`Contract Address: ${contractAddress}`);

  try {
    // Verify the contract exists and get its code
    const code = await ethers.provider.getCode(contractAddress);
    if (code === '0x') {
      throw new Error('No contract found at the provided address');
    }

    console.log('✅ Contract found at address');

    // For HealthRiskFHE, no constructor arguments are needed
    const constructorArgs: any[] = [];

    // Perform verification
    await verifyContract(contractAddress, constructorArgs);

    // Get contract instance to verify it's working
    console.log('\n🧪 Testing verified contract...');
    const HealthRiskFHE = await ethers.getContractFactory('HealthRiskFHE');
    const contract = HealthRiskFHE.attach(contractAddress);

    // Test basic contract functionality
    const owner = await contract.owner();
    console.log(`Contract owner: ${owner}`);

    const totalSubmissions = await contract.totalSubmissions();
    console.log(`Total submissions: ${totalSubmissions}`);

    const riskParams = await contract.getRiskParameters();
    console.log(`Risk parameters retrieved: ${riskParams.length} items`);

    console.log('\n✅ Contract verification and testing completed successfully!');
  } catch (error) {
    console.error('\n❌ Verification failed:');
    console.error(error);
    process.exit(1);
  }
}

// Handle errors and run verification
main()
  .then(() => {
    console.log('\n🎉 Verification process completed!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Verification process failed:');
    console.error(error);
    process.exit(1);
  });
