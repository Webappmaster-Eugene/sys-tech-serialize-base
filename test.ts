import { serialize, deserialize } from './serialize.js';

/** Результат одного теста */
interface TestResult {
  name: string;
  simpleLength: number;
  compressedLength: number;
  ratio: number;
  isCorrect: boolean;
}

/** Простая сериализация через запятую (для сравнения) */
function simpleSerialize(numbers: number[]): string {
  return numbers.join(',');
}

/** Генерирует случайные числа в диапазоне [min, max] */
function generateRandomNumbers(count: number, min = 1, max = 300): number[] {
  const numbers: number[] = [];
  for (let i = 0; i < count; i++) {
    numbers.push(Math.floor(Math.random() * (max - min + 1)) + min);
  }
  return numbers;
}

function runTest(name: string, numbers: number[]): TestResult | undefined {
  const uniqueNumbers = [...new Set(numbers)]
    .filter((n) => n >= 1 && n <= 300)
    .sort((a, b) => a - b);

  if (uniqueNumbers.length === 0) {
    console.log(`\n${name}: Пустое множество, пропуск`);
    return undefined;
  }

  const simple = simpleSerialize(uniqueNumbers);
  const compressed = serialize(uniqueNumbers);
  const decompressed = deserialize(compressed);

  const decompressedSorted = [...decompressed].sort((a, b) => a - b);
  const isCorrect =
    JSON.stringify(uniqueNumbers) === JSON.stringify(decompressedSorted);

  const simpleLength = simple.length;
  const compressedLength = compressed.length;
  const ratio = parseFloat((simpleLength / compressedLength).toFixed(2));

  console.log(`\n${name}:`);
  console.log(
    `  Исходное множество: [${uniqueNumbers.slice(0, 10).join(', ')}${
      uniqueNumbers.length > 10 ? '...' : ''
    }] (${uniqueNumbers.length} чисел)`
  );
  console.log(
    `  Простая сериализация: "${simple.substring(0, 50)}${simple.length > 50 ? '...' : ''}" (${simpleLength} символов)`
  );
  console.log(
    `  Сжатая строка: "${compressed.substring(0, 50)}${compressed.length > 50 ? '...' : ''}" (${compressedLength} символов)`
  );
  console.log(`  Коэффициент сжатия: ${ratio}x`);
  console.log(`  Корректность: ${isCorrect ? '✓ пройдено' : '✗ провал'}`);

  if (!isCorrect) {
    console.log(
      `  ОШИБКА: ожидалось ${uniqueNumbers.length} чисел, получено ${decompressed.length}`
    );
    console.log(`  Ожидалось: ${JSON.stringify(uniqueNumbers)}`);
    console.log(`  Получено: ${JSON.stringify(decompressedSorted)}`);
  }

  return { name, simpleLength, compressedLength, ratio, isCorrect };
}

console.log('='.repeat(80));
console.log('Тесты сериализации множества целых чисел');
console.log('='.repeat(80));

const results: (TestResult | undefined)[] = [];

console.log('\n' + '='.repeat(80));
console.log('КОРОТКИЕ МНОЖЕСТВА');
console.log('='.repeat(80));

results.push(runTest('Короткое множество 1 (5 чисел)', [1, 300, 237, 188, 42]));
results.push(
  runTest('Короткое множество 2 (7 чисел)', [5, 10, 15, 20, 25, 30, 35])
);
results.push(runTest('Короткое множество 3 (10 чисел)', generateRandomNumbers(10)));

console.log('\n' + '='.repeat(80));
console.log('СЛУЧАЙНЫЕ МНОЖЕСТВА');
console.log('='.repeat(80));

results.push(runTest('Случайные 50 чисел', generateRandomNumbers(50)));
results.push(runTest('Случайные 100 чисел', generateRandomNumbers(100)));
results.push(runTest('Случайные 500 чисел', generateRandomNumbers(500)));
results.push(runTest('Случайные 1000 чисел', generateRandomNumbers(1000)));

console.log('\n' + '='.repeat(80));
console.log('ГРАНИЧНЫЕ СЛУЧАИ');
console.log('='.repeat(80));

const oneDigit = Array.from({ length: 9 }, (_, i) => i + 1);
results.push(runTest('Все однозначные (1–9)', oneDigit));

const twoDigit = Array.from({ length: 90 }, (_, i) => i + 10);
results.push(runTest('Все двузначные (10–99)', twoDigit));

const threeDigit = Array.from({ length: 201 }, (_, i) => i + 100);
results.push(runTest('Все трёхзначные (100–300)', threeDigit));

const eachThreeTimes: number[] = [];
for (let i = 1; i <= 300; i++) {
  eachThreeTimes.push(i, i, i);
}
results.push(
  runTest('Каждое число по 3 раза (900 чисел, 300 уникальных)', eachThreeTimes)
);

console.log('\n' + '='.repeat(80));
console.log('КРАЙНИЕ СЛУЧАИ');
console.log('='.repeat(80));

results.push(runTest('Одно число', [42]));
results.push(
  runTest('Все числа 1–300', Array.from({ length: 300 }, (_, i) => i + 1))
);
results.push(runTest('Минимальное множество (1, 300)', [1, 300]));
results.push(
  runTest(
    'Подряд идущие (1–50)',
    Array.from({ length: 50 }, (_, i) => i + 1)
  )
);
results.push(
  runTest('Разреженное (1, 100, 200, 300)', [1, 100, 200, 300])
);

console.log('\n' + '='.repeat(80));
console.log('ДОПОЛНИТЕЛЬНЫЕ ТЕСТЫ');
console.log('='.repeat(80));

results.push(
  runTest('Чуть ниже порога (149 чисел)', generateRandomNumbers(149))
);
results.push(
  runTest('Чуть выше порога (151 число)', generateRandomNumbers(151))
);
results.push(runTest('На пороге (150 чисел)', generateRandomNumbers(150)));
results.push(
  runTest(
    'Много дубликатов (1000 чисел, 50 уникальных)',
    Array.from({ length: 1000 }, () => Math.floor(Math.random() * 50) + 1)
  )
);

console.log('\n' + '='.repeat(80));
console.log('ИТОГИ');
console.log('='.repeat(80));

const validResults = results.filter((r): r is TestResult => r != null);
const passed = validResults.filter((r) => r.isCorrect).length;
const total = validResults.length;
const avgRatio =
  validResults.reduce((sum, r) => sum + r.ratio, 0) / total;
const minRatio = Math.min(...validResults.map((r) => r.ratio));
const maxRatio = Math.max(...validResults.map((r) => r.ratio));

console.log(`\nВсего тестов: ${total}`);
console.log(`Пройдено: ${passed}`);
console.log(`Провалено: ${total - passed}`);
console.log(`Средний коэффициент сжатия: ${avgRatio.toFixed(2)}x`);
console.log(`Минимальный коэффициент: ${minRatio.toFixed(2)}x`);
console.log(`Максимальный коэффициент: ${maxRatio.toFixed(2)}x`);

const below2x = validResults.filter((r) => r.ratio < 2.0);
if (below2x.length > 0) {
  console.log(`\n⚠ Предупреждение: ${below2x.length} тест(ов) ниже 2x сжатия:`);
  below2x.forEach((r) => {
    console.log(`  - ${r.name}: ${r.ratio.toFixed(2)}x`);
  });
} else {
  console.log(`\n✓ Все тесты дают сжатие не менее 2x`);
}

console.log('\n' + '='.repeat(80));
