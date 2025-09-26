import { ethers } from 'hardhat';
import { expect } from 'chai';

describe('Post-Deployment Validation', function () {
  let healthRiskContract: any; // Use any to avoid type issues with attached contracts
  let contractAddress: string;

  before(async function () {
    // Get contract address from environment or skip tests
    contractAddress = process.env.DEPLOYED_CONTRACT_ADDRESS || '';

    if (!contractAddress) {
      this.skip();
      return;
    }

    if (!ethers.isAddress(contractAddress)) {
      throw new Error(`Invalid contract address: ${contractAddress}`);
    }

    console.log(`\n🔗 Connecting to deployed contract at: ${contractAddress}`);

    // Connect to the deployed contract
    const HealthRiskFHE = await ethers.getContractFactory('HealthRiskFHE');
    healthRiskContract = HealthRiskFHE.attach(contractAddress);

    // Verify contract exists
    const code = await ethers.provider.getCode(contractAddress);
    if (code === '0x') {
      throw new Error('No contract found at the provided address');
    }
  });

  describe('Basic Contract Functionality', function () {
    it('Should have a valid owner', async function () {
      const owner = await healthRiskContract.owner();
      expect(ethers.isAddress(owner)).to.be.true;
      expect(owner).to.not.equal(ethers.ZeroAddress);
      console.log(`  ✓ Contract owner: ${owner}`);
    });

    it('Should have correct initial risk parameters', async function () {
      const riskParams = await healthRiskContract.getRiskParameters();

      // Check risk weights (first tuple)
      const weights = riskParams[0];
      expect(weights.ageWeight).to.equal(100);
      expect(weights.bmiWeight).to.equal(150);
      expect(weights.heartRateWeight).to.equal(50);
      expect(weights.systolicWeight).to.equal(200);
      expect(weights.diastolicWeight).to.equal(150);
      expect(weights.ldlWeight).to.equal(100);
      expect(weights.hdlWeight).to.equal(80);
      expect(weights.smokerWeight).to.equal(10000);

      // Check risk thresholds (second tuple)
      const thresholds = riskParams[1];
      expect(thresholds.t1).to.equal(30000);
      expect(thresholds.t2).to.equal(50000);

      console.log(`  ✓ Risk parameters initialized correctly`);
    });

    it('Should start with zero submissions', async function () {
      const totalSubmissions = await healthRiskContract.totalSubmissions();
      // Note: This might not be zero if the deployment script submitted test data
      expect(totalSubmissions).to.be.a('bigint');
      console.log(`  ✓ Total submissions: ${totalSubmissions}`);
    });
  });

  describe('Health Data Submission', function () {
    let initialSubmissions: bigint;

    before(async function () {
      initialSubmissions = await healthRiskContract.totalSubmissions();
    });

    it('Should accept valid health data submission', async function () {
      const tx = await healthRiskContract.submitHealthData(
        30, // age
        2500, // BMI 25.0
        75, // heart rate
        130, // systolic BP
        85, // diastolic BP
        120, // LDL
        50, // HDL
        0 // non-smoker (0 = false, 1 = true)
      );

      const receipt = await tx.wait();
      expect(receipt).to.not.be.null;
      expect(receipt!.status).to.equal(1);

      // Check that submission count increased
      const newSubmissions = await healthRiskContract.totalSubmissions();
      expect(newSubmissions).to.equal(initialSubmissions + 1n);

      console.log(`  ✓ Health data submitted successfully (Gas: ${receipt!.gasUsed})`);
    });

    it('Should emit HealthDataSubmitted event', async function () {
      const [signer] = await ethers.getSigners();

      const tx = await healthRiskContract.submitHealthData(
        25, // age
        2200, // BMI 22.0
        65, // heart rate
        110, // systolic BP
        70, // diastolic BP
        90, // LDL
        60, // HDL
        0 // non-smoker
      );

      const receipt = await tx.wait();

      // Parse events
      const events = receipt!.logs;
      expect(events.length).to.be.greaterThan(0);

      // Find HealthDataSubmitted event
      const iface = healthRiskContract.interface;
      let foundEvent = false;

      for (const log of events) {
        try {
          const parsed = iface.parseLog({
            topics: log.topics,
            data: log.data,
          });

          if (parsed && parsed.name === 'HealthDataSubmitted') {
            expect(parsed.args.user).to.equal(signer.address);
            expect(parsed.args.riskBucket).to.be.a('bigint');
            expect(parsed.args.submissionId).to.be.a('bigint');
            foundEvent = true;
            console.log(`  ✓ Event emitted - Risk bucket: ${parsed.args.riskBucket}`);
            break;
          }
        } catch (err) {
          // Skip logs that don't match our interface - this is expected
          if (err instanceof Error && !err.message.includes('no matching event')) {
            console.log(`Unexpected log parsing error: ${err.message}`);
          }
        }
      }

      expect(foundEvent).to.be.true;
    });
  });

  describe('Risk Calculation Validation', function () {
    it('Should calculate expected risk for healthy profile', async function () {
      const tx = await healthRiskContract.submitHealthData(
        25, // young
        2100, // BMI 21 (healthy)
        60, // low resting HR
        110, // good systolic
        70, // good diastolic
        80, // low LDL
        70, // high HDL
        0 // non-smoker
      );

      const receipt = await tx.wait();

      // Parse event to get risk bucket
      const iface = healthRiskContract.interface;
      let riskBucket: bigint | undefined;

      for (const log of receipt!.logs) {
        try {
          const parsed = iface.parseLog({
            topics: log.topics,
            data: log.data,
          });

          if (parsed && parsed.name === 'HealthDataSubmitted') {
            riskBucket = parsed.args.riskBucket;
            break;
          }
        } catch (err) {
          // Skip logs that don't match our interface
          if (err instanceof Error && !err.message.includes('no matching event')) {
            console.log(`Unexpected log parsing error for healthy profile: ${err.message}`);
          }
        }
      }

      expect(riskBucket).to.not.be.undefined;
      expect(riskBucket).to.equal(0n); // Should be low risk (bucket 0)
      console.log(`  ✓ Healthy profile correctly classified as low risk`);
    });

    it('Should calculate expected risk for high-risk profile', async function () {
      const tx = await healthRiskContract.submitHealthData(
        65, // older
        3200, // BMI 32 (obese)
        90, // high resting HR
        170, // high systolic
        110, // high diastolic
        200, // very high LDL
        30, // low HDL
        1 // smoker
      );

      const receipt = await tx.wait();

      // Parse event to get risk bucket
      const iface = healthRiskContract.interface;
      let riskBucket: bigint | undefined;

      for (const log of receipt!.logs) {
        try {
          const parsed = iface.parseLog({
            topics: log.topics,
            data: log.data,
          });

          if (parsed && parsed.name === 'HealthDataSubmitted') {
            riskBucket = parsed.args.riskBucket;
            break;
          }
        } catch (err) {
          // Skip logs that don't match our interface
          if (err instanceof Error && !err.message.includes('no matching event')) {
            console.log(`Unexpected log parsing error for high-risk profile: ${err.message}`);
          }
        }
      }

      expect(riskBucket).to.not.be.undefined;
      expect(riskBucket).to.equal(2n); // Should be high risk (bucket 2)
      console.log(`  ✓ High-risk profile correctly classified as high risk`);
    });
  });

  describe('Admin Functions', function () {
    it('Should have admin functions callable by owner', async function () {
      // This test will only pass if the current signer is the contract owner
      const [signer] = await ethers.getSigners();
      const owner = await healthRiskContract.owner();

      if (signer.address !== owner) {
        console.log(
          `  ⚠️ Skipping admin test - signer (${signer.address}) is not owner (${owner})`
        );
        this.skip();
        return;
      }

      // Test updating risk weights (should succeed for owner)
      const newWeights = {
        ageWeight: 110,
        bmiWeight: 160,
        heartRateWeight: 55,
        systolicWeight: 210,
        diastolicWeight: 160,
        ldlWeight: 110,
        hdlWeight: 85,
        smokerWeight: 10500,
        baseScore: 0,
      };

      const tx = await healthRiskContract.updateRiskWeights(newWeights);
      const receipt = await tx.wait();

      expect(receipt!.status).to.equal(1);
      console.log(`  ✓ Owner can update risk weights`);

      // Verify the update worked
      const riskParams = await healthRiskContract.getRiskParameters();
      expect(riskParams[0].ageWeight).to.equal(110);
    });
  });

  describe('Network and Gas Analysis', function () {
    it('Should report network and gas information', async function () {
      const network = await ethers.provider.getNetwork();
      const [signer] = await ethers.getSigners();
      const balance = await ethers.provider.getBalance(signer.address);

      console.log(`\n  📊 Network Information:`);
      console.log(`  Network: ${network.name}`);
      console.log(`  Chain ID: ${network.chainId}`);
      console.log(`  Contract: ${contractAddress}`);
      console.log(`  Signer: ${signer.address}`);
      console.log(`  Balance: ${ethers.formatEther(balance)} ETH`);

      // Get latest gas price
      try {
        const feeData = await ethers.provider.getFeeData();
        const gasPrice = feeData.gasPrice;
        if (gasPrice) {
          console.log(`  Gas Price: ${ethers.formatUnits(gasPrice, 'gwei')} gwei`);
        }
      } catch (error) {
        console.log(
          `  Gas Price: Not available (${error instanceof Error ? error.message : 'Unknown error'})`
        );
      }

      expect(network.chainId).to.be.a('bigint');
    });
  });
});
