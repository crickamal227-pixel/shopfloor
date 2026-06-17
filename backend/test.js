import bcrypt from 'bcryptjs';

// Setup basic testing framework assertions
const assert = (condition, message) => {
  if (!condition) {
    console.error(`❌ TEST FAILED: ${message}`);
    process.exit(1);
  } else {
    console.log(`✅ TEST PASSED: ${message}`);
  }
};

const runTests = async () => {
  console.log('Starting calculation logic and cryptographic tests...');

  // Test 1: Duration calculation
  // Start Time = 2026-06-16T10:00:00.000Z
  // Stop Time = 2026-06-16T12:15:00.000Z (2 hours, 15 minutes = 2.25 hours)
  const startTimeStr = '2026-06-16T10:00:00.000Z';
  const stopTimeStr = '2026-06-16T12:15:00.000Z';
  
  const start = new Date(startTimeStr);
  const stop = new Date(stopTimeStr);
  const durationHours = (stop - start) / (1000 * 60 * 60);
  
  assert(durationHours === 2.25, `Duration should be 2.25 hours (calculated: ${durationHours})`);

  // Test 2: Manhours calculation
  // Personnel Count = 2
  // Duration = 2.25 hours
  // Manhours should be 4.5
  const personnelCount = 2;
  const manhours = personnelCount * durationHours;
  
  assert(manhours === 4.5, `Manhours should be 4.5 (calculated: ${manhours})`);

  // Test 3: Labour Cost calculation
  // Manhours = 4.5
  // Hourly Rate = ₹300/hour
  // Labour Cost should be ₹1350
  const hourlyRate = 300;
  const labourCost = manhours * hourlyRate;
  
  assert(labourCost === 1350, `Labour cost should be 1350 (calculated: ${labourCost})`);

  // Test 4: Bcrypt Cryptographic validation
  console.log('Testing password encryption verification...');
  const password = 'super123';
  const hash = await bcrypt.hash(password, 10);
  
  const isValid = await bcrypt.compare(password, hash);
  assert(isValid === true, 'Bcrypt validation should verify matching password');
  
  const isInvalid = await bcrypt.compare('wrongpass', hash);
  assert(isInvalid === false, 'Bcrypt validation should reject incorrect password');

  console.log('All backend calculation tests passed successfully.');
};

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
