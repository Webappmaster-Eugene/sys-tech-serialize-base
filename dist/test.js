/**
 * Comprehensive test suite for integer set serialization
 */
import { serialize, deserialize } from './serialize.js';
function simpleSerialize(numbers) {
    return numbers.join(',');
}
function generateRandomNumbers(count, min = 1, max = 300) {
    const numbers = [];
    for (let i = 0; i < count; i++) {
        numbers.push(Math.floor(Math.random() * (max - min + 1)) + min);
    }
    return numbers;
}
function runTest(name, numbers) {
    const uniqueNumbers = [...new Set(numbers)]
        .filter((n) => n >= 1 && n <= 300)
        .sort((a, b) => a - b);
    if (uniqueNumbers.length === 0) {
        console.log(`\n${name}: Empty set, skipping`);
        return undefined;
    }
    const simple = simpleSerialize(uniqueNumbers);
    const compressed = serialize(uniqueNumbers);
    const decompressed = deserialize(compressed);
    const decompressedSorted = [...decompressed].sort((a, b) => a - b);
    const isCorrect = JSON.stringify(uniqueNumbers) === JSON.stringify(decompressedSorted);
    const simpleLength = simple.length;
    const compressedLength = compressed.length;
    const ratio = parseFloat((simpleLength / compressedLength).toFixed(2));
    console.log(`\n${name}:`);
    console.log(`  Original set: [${uniqueNumbers.slice(0, 10).join(', ')}${uniqueNumbers.length > 10 ? '...' : ''}] (${uniqueNumbers.length} numbers)`);
    console.log(`  Simple serialization: "${simple.substring(0, 50)}${simple.length > 50 ? '...' : ''}" (${simpleLength} chars)`);
    console.log(`  Compressed: "${compressed.substring(0, 50)}${compressed.length > 50 ? '...' : ''}" (${compressedLength} chars)`);
    console.log(`  Compression ratio: ${ratio}x`);
    console.log(`  Correctness: ${isCorrect ? '✓ PASS' : '✗ FAIL'}`);
    if (!isCorrect) {
        console.log(`  ERROR: Expected ${uniqueNumbers.length} numbers, got ${decompressed.length}`);
        console.log(`  Expected: ${JSON.stringify(uniqueNumbers)}`);
        console.log(`  Got: ${JSON.stringify(decompressedSorted)}`);
    }
    return { name, simpleLength, compressedLength, ratio, isCorrect };
}
console.log('='.repeat(80));
console.log('Integer Set Serialization Test Suite');
console.log('='.repeat(80));
const results = [];
console.log('\n' + '='.repeat(80));
console.log('SHORT SETS');
console.log('='.repeat(80));
results.push(runTest('Short set 1 (5 numbers)', [1, 300, 237, 188, 42]));
results.push(runTest('Short set 2 (7 numbers)', [5, 10, 15, 20, 25, 30, 35]));
results.push(runTest('Short set 3 (10 numbers)', generateRandomNumbers(10)));
console.log('\n' + '='.repeat(80));
console.log('RANDOM SETS');
console.log('='.repeat(80));
results.push(runTest('Random 50 numbers', generateRandomNumbers(50)));
results.push(runTest('Random 100 numbers', generateRandomNumbers(100)));
results.push(runTest('Random 500 numbers', generateRandomNumbers(500)));
results.push(runTest('Random 1000 numbers', generateRandomNumbers(1000)));
console.log('\n' + '='.repeat(80));
console.log('BOUNDARY CASES');
console.log('='.repeat(80));
const oneDigit = Array.from({ length: 9 }, (_, i) => i + 1);
results.push(runTest('All 1-digit numbers (1-9)', oneDigit));
const twoDigit = Array.from({ length: 90 }, (_, i) => i + 10);
results.push(runTest('All 2-digit numbers (10-99)', twoDigit));
const threeDigit = Array.from({ length: 201 }, (_, i) => i + 100);
results.push(runTest('All 3-digit numbers (100-300)', threeDigit));
const eachThreeTimes = [];
for (let i = 1; i <= 300; i++) {
    eachThreeTimes.push(i, i, i);
}
results.push(runTest('Each number 3 times (900 total, 300 unique)', eachThreeTimes));
console.log('\n' + '='.repeat(80));
console.log('EDGE CASES');
console.log('='.repeat(80));
results.push(runTest('Single number', [42]));
results.push(runTest('All numbers 1-300', Array.from({ length: 300 }, (_, i) => i + 1)));
results.push(runTest('Minimal set (1, 300)', [1, 300]));
results.push(runTest('Consecutive numbers (1-50)', Array.from({ length: 50 }, (_, i) => i + 1)));
results.push(runTest('Sparse set (1, 100, 200, 300)', [1, 100, 200, 300]));
console.log('\n' + '='.repeat(80));
console.log('ADDITIONAL TEST CASES');
console.log('='.repeat(80));
results.push(runTest('Just below threshold (149 numbers)', generateRandomNumbers(149)));
results.push(runTest('Just above threshold (151 numbers)', generateRandomNumbers(151)));
results.push(runTest('At threshold (150 numbers)', generateRandomNumbers(150)));
results.push(runTest('Many duplicates (1000 numbers, 50 unique)', Array.from({ length: 1000 }, () => Math.floor(Math.random() * 50) + 1)));
console.log('\n' + '='.repeat(80));
console.log('SUMMARY');
console.log('='.repeat(80));
const validResults = results.filter((r) => r != null);
const passed = validResults.filter((r) => r.isCorrect).length;
const total = validResults.length;
const avgRatio = validResults.reduce((sum, r) => sum + r.ratio, 0) / total;
const minRatio = Math.min(...validResults.map((r) => r.ratio));
const maxRatio = Math.max(...validResults.map((r) => r.ratio));
console.log(`\nTotal tests: ${total}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${total - passed}`);
console.log(`Average compression ratio: ${avgRatio.toFixed(2)}x`);
console.log(`Min compression ratio: ${minRatio.toFixed(2)}x`);
console.log(`Max compression ratio: ${maxRatio.toFixed(2)}x`);
const below2x = validResults.filter((r) => r.ratio < 2.0);
if (below2x.length > 0) {
    console.log(`\n⚠ WARNING: ${below2x.length} test(s) below 2x compression:`);
    below2x.forEach((r) => {
        console.log(`  - ${r.name}: ${r.ratio.toFixed(2)}x`);
    });
}
else {
    console.log(`\n✓ All tests achieve at least 2x compression!`);
}
console.log('\n' + '='.repeat(80));
//# sourceMappingURL=test.js.map