/**
 * Serialization/Deserialization for sets of integers (1-300)
 * Uses hybrid approach: bitmask for dense sets, delta encoding for sparse sets
 */
// Base-95 encoding: uses ASCII characters 32-126 (95 printable characters)
const BASE95_START = 32;
const BASE95_SIZE = 95;
/**
 * Encode a number in base-95
 */
function encodeBase95(num) {
    if (num === 0)
        return String.fromCharCode(BASE95_START);
    const chars = [];
    let n = num;
    while (n > 0) {
        chars.push(String.fromCharCode(BASE95_START + (n % BASE95_SIZE)));
        n = Math.floor(n / BASE95_SIZE);
    }
    return chars.reverse().join('');
}
/**
 * Encode a number in base-95 with fixed width (padded with leading zeros)
 */
function encodeBase95Fixed(num, width) {
    let encoded = encodeBase95(num);
    while (encoded.length < width) {
        encoded = String.fromCharCode(BASE95_START) + encoded;
    }
    return encoded;
}
/**
 * Encode a number in base-95 with variable length
 * - Numbers 0-93: direct encoding (1 char)
 * - Numbers 94-188: prefix + 1 digit (2 chars)
 * - Numbers 189-300: prefix + 2 digits (3 chars)
 */
function encodeBase95Variable(num) {
    if (num < 94) {
        return String.fromCharCode(BASE95_START + num);
    }
    else if (num < 189) {
        const remainder = num - 94;
        return String.fromCharCode(126) + String.fromCharCode(BASE95_START + remainder);
    }
    else {
        const remainder = num - 94;
        const digit1 = Math.floor(remainder / BASE95_SIZE);
        const digit2 = remainder % BASE95_SIZE;
        return (String.fromCharCode(126) +
            String.fromCharCode(BASE95_START + digit1) +
            String.fromCharCode(BASE95_START + digit2));
    }
}
/**
 * Decode a base-95 encoded string to a number
 */
function decodeBase95(str) {
    let num = 0;
    for (let i = 0; i < str.length; i++) {
        const charCode = str.charCodeAt(i) - BASE95_START;
        num = num * BASE95_SIZE + charCode;
    }
    return num;
}
/**
 * Decode a variable-length base-95 encoded number
 */
function decodeBase95Variable(str, startIndex = 0) {
    if (startIndex >= str.length) {
        throw new Error('Unexpected end of string');
    }
    const firstChar = str.charCodeAt(startIndex);
    if (firstChar < 126) {
        return { value: firstChar - BASE95_START, length: 1 };
    }
    else if (firstChar === 126) {
        if (startIndex + 1 >= str.length) {
            throw new Error('Unexpected end of string after prefix');
        }
        const secondChar = str.charCodeAt(startIndex + 1) - BASE95_START;
        if (secondChar < 0 || secondChar >= BASE95_SIZE) {
            throw new Error(`Invalid base-95 character`);
        }
        if (secondChar < BASE95_SIZE) {
            const value2Char = 94 + secondChar;
            if (startIndex + 2 < str.length) {
                const thirdChar = str.charCodeAt(startIndex + 2) - BASE95_START;
                if (thirdChar >= 0 && thirdChar < BASE95_SIZE) {
                    const remainder3Char = secondChar * BASE95_SIZE + thirdChar;
                    const value3Char = 94 + remainder3Char;
                    if (value3Char >= 189 && value3Char <= 300 && secondChar >= 1) {
                        return { value: value3Char, length: 3 };
                    }
                }
            }
            return { value: value2Char, length: 2 };
        }
        throw new Error(`Invalid encoding`);
    }
    else {
        throw new Error(`Invalid encoding character: ${firstChar}`);
    }
}
/**
 * Create a bitmask from a set of numbers (1-300)
 */
function createBitmask(numbers) {
    const buffer = Buffer.alloc(38, 0);
    for (const num of numbers) {
        const bitIndex = num - 1;
        const byteIndex = Math.floor(bitIndex / 8);
        const bitOffset = bitIndex % 8;
        buffer[byteIndex] |= 1 << (7 - bitOffset);
    }
    return buffer;
}
/**
 * Extract numbers from a bitmask
 */
function extractFromBitmask(buffer) {
    const numbers = [];
    for (let bitIndex = 0; bitIndex < 300; bitIndex++) {
        const byteIndex = Math.floor(bitIndex / 8);
        const bitOffset = bitIndex % 8;
        if (buffer[byteIndex] & (1 << (7 - bitOffset))) {
            numbers.push(bitIndex + 1);
        }
    }
    return numbers;
}
/**
 * Serialize a set of integers (1-300) to a compact string
 */
export function serialize(numbers) {
    if (!numbers || numbers.length === 0) {
        return '';
    }
    const uniqueNumbers = [...new Set(numbers)].filter((n) => n >= 1 && n <= 300);
    if (uniqueNumbers.length === 0) {
        return '';
    }
    const n = uniqueNumbers.length;
    const sorted = [...uniqueNumbers].sort((a, b) => a - b);
    if (n === 1) {
        return 'S' + encodeBase95Variable(sorted[0]);
    }
    else if (n === 2) {
        const delta = sorted[1] - sorted[0];
        return 'T' + encodeBase95Variable(sorted[0]) + encodeBase95Variable(delta);
    }
    let actualDeltaLength = encodeBase95Variable(n).length;
    actualDeltaLength += encodeBase95Variable(sorted[0]).length;
    for (let i = 1; i < sorted.length; i++) {
        const delta = sorted[i] - sorted[i - 1];
        actualDeltaLength += encodeBase95Variable(delta).length;
    }
    if (n > 80 || (actualDeltaLength > 51 && n > 10)) {
        const bitmask = createBitmask(uniqueNumbers);
        const base64 = bitmask.toString('base64');
        return 'B' + base64;
    }
    else {
        let result = encodeBase95Variable(n);
        result += encodeBase95Variable(sorted[0]);
        for (let i = 1; i < sorted.length; i++) {
            const delta = sorted[i] - sorted[i - 1];
            result += encodeBase95Variable(delta);
        }
        return 'D' + result;
    }
}
/**
 * Deserialize a compressed string back to an array of integers
 */
export function deserialize(str) {
    if (!str || str.length === 0) {
        return [];
    }
    const method = str[0];
    const data = str.slice(1);
    if (method === 'B') {
        const buffer = Buffer.from(data, 'base64');
        return extractFromBitmask(buffer);
    }
    else if (method === 'D') {
        return decodeDeltaEncodingVariable(data);
    }
    else if (method === 'S') {
        const result = decodeBase95Variable(data, 0);
        return [result.value];
    }
    else if (method === 'T') {
        const firstResult = decodeBase95Variable(data, 0);
        const deltaResult = decodeBase95Variable(data, firstResult.length);
        return [firstResult.value, firstResult.value + deltaResult.value];
    }
    else {
        throw new Error(`Unknown serialization method: ${method}`);
    }
}
/**
 * Decode delta encoding with variable-length numbers
 */
function decodeDeltaEncodingVariable(data) {
    if (data.length === 0) {
        return [];
    }
    const numbers = [];
    let i = 0;
    const countResult = decodeBase95Variable(data, i);
    const count = countResult.value;
    i += countResult.length;
    if (count === 0) {
        return [];
    }
    const firstResult = decodeBase95Variable(data, i);
    numbers.push(firstResult.value);
    i += firstResult.length;
    for (let j = 1; j < count; j++) {
        if (i >= data.length) {
            break;
        }
        const deltaResult = decodeBase95Variable(data, i);
        const delta = deltaResult.value;
        const nextNum = numbers[numbers.length - 1] + delta;
        numbers.push(nextNum);
        i += deltaResult.length;
    }
    return numbers;
}
//# sourceMappingURL=serialize.js.map