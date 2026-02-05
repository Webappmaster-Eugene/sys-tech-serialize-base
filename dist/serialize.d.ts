/**
 * Serialization/Deserialization for sets of integers (1-300)
 * Uses hybrid approach: bitmask for dense sets, delta encoding for sparse sets
 */
/**
 * Serialize a set of integers (1-300) to a compact string
 */
export declare function serialize(numbers: number[]): string;
/**
 * Deserialize a compressed string back to an array of integers
 */
export declare function deserialize(str: string): number[];
//# sourceMappingURL=serialize.d.ts.map