import { ethers } from 'hardhat';

async function main() {
  console.log('\n🚀 Starting HealthRiskFHE contract deployment...\n');

  // Get the deployment account
  const [deployer] = await ethers.getSigners();
  console.log(`Deploying contracts with account: ${deployer.address}`);

  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Account balance: ${ethers.formatEther(balance)} ETH\n`);

  if (balance === 0n) {
    throw new Error('Deployer account has no funds');
  }

  // Deploy the contract
  console.log('📦 Deploying HealthRiskFHE contract...');
  const HealthRiskFHE = await ethers.getContractFactory('HealthRiskFHE');

  // Deploy with initial parameters
  const healthRiskContract = await HealthRiskFHE.deploy();
  await healthRiskContract.waitForDeployment();

  const contractAddress = await healthRiskContract.getAddress();
  console.log(`✅ HealthRiskFHE deployed to: ${contractAddress}\n`);

  // Verify deployment by checking initial state
  console.log('🔍 Verifying deployment...');

  const owner = await healthRiskContract.owner();
  console.log(`Contract owner: ${owner}`);
  console.log(`Expected owner: ${deployer.address}`);

  if (owner !== deployer.address) {
    throw new Error('Owner verification failed');
  }

  // Check initial risk weights
  const riskParams = await healthRiskContract.getRiskParameters();
  console.log('\n📊 Initial Risk Parameters:');
  console.log(`Age weight: ${riskParams[0].ageWeight}`);
  console.log(`BMI weight: ${riskParams[0].bmiWeight}`);
  console.log(`Heart rate weight: ${riskParams[0].heartRateWeight}`);
  console.log(`Systolic BP weight: ${riskParams[0].systolicWeight}`);
  console.log(`Diastolic BP weight: ${riskParams[0].diastolicWeight}`);
  console.log(`LDL weight: ${riskParams[0].ldlWeight}`);
  console.log(`HDL weight: ${riskParams[0].hdlWeight}`);
  console.log(`Smoker weight: ${riskParams[0].smokerWeight}`);
  console.log(`Base score: ${riskParams[0].baseScore}`);
  console.log(`Risk threshold T1: ${riskParams[1].t1}`);
  console.log(`Risk threshold T2: ${riskParams[1].t2}`);

  // Test a sample health data submission
  console.log('\n🧪 Testing sample health data submission...');

  const tx = await healthRiskContract.submitHealthData(
    25, // age
    2200, // bmiTimes100 (BMI 22.0)
    70, // heartRate
    120, // systolicBP
    80, // diastolicBP
    100, // ldlCholesterol
    60, // hdlCholesterol
    0 // isSmoker (0 = false, 1 = true)
  );
  const receipt = await tx.wait();

  if (!receipt) {
    throw new Error('Transaction receipt is null');
  }

  console.log(`Transaction hash: ${receipt.hash}`);
  console.log(`Gas used: ${receipt.gasUsed.toString()}`);

  // Get submission count
  const totalSubmissions = await healthRiskContract.totalSubmissions();
  const userSubmissions = await healthRiskContract.getUserSubmissionCount(deployer.address);

  console.log(`Total submissions: ${totalSubmissions}`);
  console.log(`User submissions: ${userSubmissions}`);

  // Parse events from the transaction
  const iface = healthRiskContract.interface;
  const logs = receipt.logs || [];

  for (const log of logs) {
    try {
      const parsed = iface.parseLog({
        topics: log.topics,
        data: log.data,
      });

      if (parsed && parsed.name === 'HealthDataSubmitted') {
        console.log(`\n📋 Health Data Submitted Event:`);
        console.log(`User: ${parsed.args.user}`);
        console.log(`Risk bucket: ${parsed.args.riskBucket}`);
        console.log(`Submission ID: ${parsed.args.submissionId}`);
        console.log(`Timestamp: ${new Date(Number(parsed.args.timestamp) * 1000).toISOString()}`);
      }
    } catch (err) {
      // Skip logs that don't match our interface - this is expected
      console.log(
        `Skipping unrecognized log: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }

  console.log('\n✅ Deployment completed successfully!');

  // Save deployment info
  const deploymentInfo = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId,
    contractAddress,
    deployerAddress: deployer.address,
    deploymentTime: new Date().toISOString(),
    gasUsed: receipt.gasUsed.toString(),
    transactionHash: receipt.hash,
    blockNumber: receipt.blockNumber,
  };

  console.log('\n📝 Deployment Summary:');
  console.log(JSON.stringify(deploymentInfo, null, 2));

  return {
    contract: healthRiskContract,
    address: contractAddress,
    deploymentInfo,
  };
}

// Handle errors and run deployment
main()
  .then(result => {
    console.log(`\n🎉 Deployment successful! Contract address: ${result.address}`);
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Deployment failed:');
    console.error(error);
    process.exit(1);
  });
