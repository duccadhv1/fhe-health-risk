import { describe, it, expect, beforeAll } from 'vitest';
import { TFHEWrapper } from '../lib/tfhe';

describe('TFHE Integration Tests', () => {
  let tfheWrapper: TFHEWrapper;

  beforeAll(async () => {
    tfheWrapper = TFHEWrapper.getInstance();
    await tfheWrapper.initialize();
  });

  it('should initialize TFHE wrapper', () => {
    expect(tfheWrapper).toBeDefined();
    expect(tfheWrapper.isInitialized()).toBe(true);
  });

  it('should encrypt a 32-bit unsigned integer', () => {
    const value = 42;
    const encrypted = tfheWrapper.encryptU32(value);

    expect(encrypted).toBeInstanceOf(Uint8Array);
    expect(encrypted.length).toBeGreaterThan(0);
  });

  it('should encrypt health metrics', () => {
    const metrics = {
      age: 35,
      bmi: 24.5,
      heartRate: 72,
      systolicBP: 120,
      diastolicBP: 80,
      ldl: 100,
      hdl: 60,
      smoker: 0,
    };

    const encrypted = tfheWrapper.encryptHealthMetrics(metrics);

    expect(encrypted.encryptedAge).toBeInstanceOf(Uint8Array);
    expect(encrypted.encryptedBmi).toBeInstanceOf(Uint8Array);
    expect(encrypted.encryptedHeartRate).toBeInstanceOf(Uint8Array);
    expect(encrypted.encryptedSystolicBP).toBeInstanceOf(Uint8Array);
    expect(encrypted.encryptedDiastolicBP).toBeInstanceOf(Uint8Array);
    expect(encrypted.encryptedLdl).toBeInstanceOf(Uint8Array);
    expect(encrypted.encryptedHdl).toBeInstanceOf(Uint8Array);
    expect(encrypted.encryptedSmoker).toBeInstanceOf(Uint8Array);
  });

  it('should decrypt risk bucket', () => {
    const mockEncryptedBucket = new Uint8Array([1, 2, 3, 4]);
    const riskLevel = tfheWrapper.decryptRiskBucket(mockEncryptedBucket);

    expect(['Low', 'Medium', 'High']).toContain(riskLevel);
  });

  it('should get serialized public key', () => {
    const serializedKey = tfheWrapper.getSerializedPublicKey();

    expect(serializedKey).toBeInstanceOf(Uint8Array);
    expect(serializedKey.length).toBeGreaterThan(0);
  });

  it('should validate input ranges for encryption', () => {
    expect(() => tfheWrapper.encryptU32(-1)).toThrow('Value must be between 0 and 2^32-1');
    expect(() => tfheWrapper.encryptU32(4294967296)).toThrow('Value must be between 0 and 2^32-1');
  });

  it('should enforce initialization before operations', () => {
    const newWrapper = Object.create(TFHEWrapper.prototype);

    expect(() => newWrapper.encryptU32(42)).toThrow('TFHE not initialized');
    expect(() => newWrapper.decryptU32(new Uint8Array([1, 2, 3, 4]))).toThrow(
      'TFHE not initialized'
    );
    expect(() => newWrapper.getSerializedPublicKey()).toThrow('TFHE not initialized');
  });
});
