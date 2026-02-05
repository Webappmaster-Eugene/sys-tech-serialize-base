/**
 * Сериализация/десериализация множеств целых чисел (1–300).
 * Гибридный подход: битовая маска для плотных множеств, дельта-кодирование для разреженных.
 */

// Кодирование Base-95: символы ASCII 32–126 (95 печатных символов)
const BASE95_START = 32;
const BASE95_SIZE = 95;

interface DecodedValue {
  value: number;
  length: number;
}

/**
 * Кодирует число в base-95.
 */
function encodeBase95(num: number): string {
  if (num === 0) return String.fromCharCode(BASE95_START);

  const chars: string[] = [];
  let n = num;
  while (n > 0) {
    chars.push(String.fromCharCode(BASE95_START + (n % BASE95_SIZE)));
    n = Math.floor(n / BASE95_SIZE);
  }

  return chars.reverse().join('');
}

/**
 * Кодирует число в base-95 с фиксированной шириной (дополнение нулями слева).
 */
function encodeBase95Fixed(num: number, width: number): string {
  let encoded = encodeBase95(num);
  while (encoded.length < width) {
    encoded = String.fromCharCode(BASE95_START) + encoded;
  }

  return encoded;
}

/**
 * Кодирует число в base-95 с переменной длиной:
 * - 0–93: один символ
 * - 94–188: префикс + 1 цифра (2 символа)
 * - 189–300: префикс + 2 цифры (3 символа)
 */
function encodeBase95Variable(num: number): string {
  if (num < 94) {
    return String.fromCharCode(BASE95_START + num);
  } else if (num < 189) {
    const remainder = num - 94;
    return String.fromCharCode(126) + String.fromCharCode(BASE95_START + remainder);
  } else {
    const remainder = num - 94;
    const digit1 = Math.floor(remainder / BASE95_SIZE);
    const digit2 = remainder % BASE95_SIZE;

    return (
      String.fromCharCode(126) +
      String.fromCharCode(BASE95_START + digit1) +
      String.fromCharCode(BASE95_START + digit2)
    );
  }
}

/**
 * Декодирует строку в base-95 в число.
 */
function decodeBase95(str: string): number {
  let num = 0;
  for (let i = 0; i < str.length; i++) {
    const charCode = str.charCodeAt(i) - BASE95_START;
    num = num * BASE95_SIZE + charCode;
  }

  return num;
}

/**
 * Декодирует число в base-95 с переменной длиной.
 */
function decodeBase95Variable(str: string, startIndex = 0): DecodedValue {
  if (startIndex >= str.length) {
    throw new Error('Неожиданный конец строки');
  }

  const firstChar = str.charCodeAt(startIndex);

  if (firstChar < 126) {
    return { value: firstChar - BASE95_START, length: 1 };
  } else if (firstChar === 126) {
    if (startIndex + 1 >= str.length) {
      throw new Error('Неожиданный конец строки после префикса');
    }

    const secondChar = str.charCodeAt(startIndex + 1) - BASE95_START;

    if (secondChar < 0 || secondChar >= BASE95_SIZE) {
      throw new Error('Недопустимый символ base-95');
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

    throw new Error('Недопустимое кодирование');
  } else {
    throw new Error(`Недопустимый символ кодирования: ${firstChar}`);
  }
}

/**
 * Создаёт битовую маску по множеству чисел (1–300).
 */
function createBitmask(numbers: number[]): Buffer {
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
 * Извлекает числа из битовой маски.
 */
function extractFromBitmask(buffer: Buffer): number[] {
  const numbers: number[] = [];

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
 * Сериализует множество целых чисел (1–300) в компактную строку.
 */
export function serialize(numbers: number[]): string {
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
  } else if (n === 2) {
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
  } else {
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
 * Десериализует сжатую строку обратно в массив целых чисел.
 */
export function deserialize(str: string): number[] {
  if (!str || str.length === 0) {
    return [];
  }

  const method = str[0];
  const data = str.slice(1);

  if (method === 'B') {
    const buffer = Buffer.from(data, 'base64');
    return extractFromBitmask(buffer);
  } else if (method === 'D') {
    return decodeDeltaEncodingVariable(data);
  } else if (method === 'S') {
    const result = decodeBase95Variable(data, 0);
    return [result.value];
  } else if (method === 'T') {
    const firstResult = decodeBase95Variable(data, 0);
    const deltaResult = decodeBase95Variable(data, firstResult.length);
    return [firstResult.value, firstResult.value + deltaResult.value];
  } else {
    throw new Error(`Неизвестный метод сериализации: ${method}`);
  }
}

/**
 * Декодирует дельта-кодирование с числами переменной длины.
 */
function decodeDeltaEncodingVariable(data: string): number[] {
  if (data.length === 0) {
    return [];
  }

  const numbers: number[] = [];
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
