import { describe, it, expect, beforeEach } from "vitest";

interface MockContract {
  admin: string;
  paused: boolean;
  totalSupply: bigint;
  balances: Map<string, bigint>;
  stakedBalances: Map<string, bigint>;
  lockedTokens: Map<string, bigint>;
  projectMaxSupplies: Map<number, bigint>;
  governanceContract: string;
  MAX_SUPPLY: bigint;

  isAdmin(caller: string): boolean;
  setPaused(caller: string, pause: boolean): { value: boolean } | { error: number };
  setGovernanceContract(caller: string, newGovernance: string): { value: boolean } | { error: number };
  transferAdmin(caller: string, newAdmin: string): { value: boolean } | { error: number };
  setProjectMaxSupply(caller: string, projectId: number, maxSupply: bigint): { value: boolean } | { error: number };
  mint(caller: string, recipient: string, amount: bigint, projectId: number): { value: boolean } | { error: number };
  burn(caller: string, amount: bigint): { value: boolean } | { error: number };
  transfer(caller: string, recipient: string, amount: bigint): { value: boolean } | { error: number };
  stake(caller: string, amount: bigint, projectId: number): { value: boolean } | { error: number };
  unstake(caller: string, amount: bigint, projectId: number): { value: boolean } | { error: number };
}

const mockContract: MockContract = {
  admin: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
  paused: false,
  totalSupply: 0n,
  balances: new Map(),
  stakedBalances: new Map(),
  lockedTokens: new Map(),
  projectMaxSupplies: new Map(),
  governanceContract: "SP000000000000000000002Q6VF78",
  MAX_SUPPLY: 1_000_000_000_000n,

  isAdmin(caller: string) {
    return caller === this.admin;
  },

  setPaused(caller: string, pause: boolean) {
    if (!this.isAdmin(caller)) return { error: 100 };
    this.paused = pause;
    return { value: pause };
  },

  setGovernanceContract(caller: string, newGovernance: string) {
    if (!this.isAdmin(caller)) return { error: 100 };
    if (newGovernance === "SP000000000000000000002Q6VF78") return { error: 105 };
    this.governanceContract = newGovernance;
    return { value: true };
  },

  transferAdmin(caller: string, newAdmin: string) {
    if (!this.isAdmin(caller)) return { error: 100 };
    if (newAdmin === "SP000000000000000000002Q6VF78") return { error: 105 };
    this.admin = newAdmin;
    return { value: true };
  },

  setProjectMaxSupply(caller: string, projectId: number, maxSupply: bigint) {
    if (!this.isAdmin(caller)) return { error: 100 };
    if (maxSupply <= 0n) return { error: 106 };
    this.projectMaxSupplies.set(projectId, maxSupply);
    return { value: true };
  },

  mint(caller: string, recipient: string, amount: bigint, projectId: number) {
    if (!this.isAdmin(caller)) return { error: 100 };
    if (recipient === "SP000000000000000000002Q6VF78") return { error: 105 };
    if (amount <= 0n) return { error: 106 };
    const projectSupply = this.projectMaxSupplies.get(projectId) || 0n;
    const currentSupply = this.balances.get(recipient) || 0n;
    if (this.totalSupply + amount > this.MAX_SUPPLY) return { error: 103 };
    if (currentSupply + amount > projectSupply) return { error: 103 };
    this.balances.set(recipient, currentSupply + amount);
    this.totalSupply += amount;
    return { value: true };
  },

  burn(caller: string, amount: bigint) {
    if (this.paused) return { error: 104 };
    if (amount <= 0n) return { error: 106 };
    const balance = this.balances.get(caller) || 0n;
    if (balance < amount) return { error: 101 };
    this.balances.set(caller, balance - amount);
    this.totalSupply -= amount;
    return { value: true };
  },

  transfer(caller: string, recipient: string, amount: bigint) {
    if (this.paused) return { error: 104 };
    if (recipient === "SP000000000000000000002Q6VF78") return { error: 105 };
    if (amount <= 0n) return { error: 106 };
    const senderBalance = this.balances.get(caller) || 0n;
    if (senderBalance < amount) return { error: 101 };
    this.balances.set(caller, senderBalance - amount);
    this.balances.set(recipient, (this.balances.get(recipient) || 0n) + amount);
    return { value: true };
  },

  stake(caller: string, amount: bigint, projectId: number) {
    if (this.paused) return { error: 104 };
    if (amount <= 0n) return { error: 106 };
    const balance = this.balances.get(caller) || 0n;
    if (balance < amount) return { error: 101 };
    this.balances.set(caller, balance - amount);
    this.stakedBalances.set(caller, (this.stakedBalances.get(caller) || 0n) + amount);
    this.lockedTokens.set(`${caller}-${projectId}`, amount);
    return { value: true };
  },

  unstake(caller: string, amount: bigint, projectId: number) {
    if (this.paused) return { error: 104 };
    if (amount <= 0n) return { error: 106 };
    const stakedBalance = this.stakedBalances.get(caller) || 0n;
    const lockedAmount = this.lockedTokens.get(`${caller}-${projectId}`) || 0n;
    if (stakedBalance < amount || lockedAmount < amount) return { error: 102 };
    this.stakedBalances.set(caller, stakedBalance - amount);
    this.balances.set(caller, (this.balances.get(caller) || 0n) + amount);
    this.lockedTokens.set(`${caller}-${projectId}`, lockedAmount - amount);
    return { value: true };
  },
};

describe("Conservation Token Contract", () => {
  beforeEach(() => {
    mockContract.admin = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM";
    mockContract.paused = false;
    mockContract.totalSupply = 0n;
    mockContract.balances = new Map();
    mockContract.stakedBalances = new Map();
    mockContract.lockedTokens = new Map();
    mockContract.projectMaxSupplies = new Map();
    mockContract.governanceContract = "SP000000000000000000002Q6VF78";
  });

  it("should allow admin to set governance contract", () => {
    const result = mockContract.setGovernanceContract(mockContract.admin, "ST2CY5...");
    expect(result).toEqual({ value: true });
    expect(mockContract.governanceContract).toBe("ST2CY5...");
  });

  it("should prevent non-admin from setting governance contract", () => {
    const result = mockContract.setGovernanceContract("ST2CY5...", "ST3NB...");
    expect(result).toEqual({ error: 100 });
  });

  it("should allow admin to set project max supply", () => {
    const result = mockContract.setProjectMaxSupply(mockContract.admin, 1, 1000n);
    expect(result).toEqual({ value: true });
    expect(mockContract.projectMaxSupplies.get(1)).toBe(1000n);
  });

  it("should prevent invalid max supply", () => {
    const result = mockContract.setProjectMaxSupply(mockContract.admin, 1, 0n);
    expect(result).toEqual({ error: 106 });
  });

  it("should mint tokens for valid project", () => {
    mockContract.setProjectMaxSupply(mockContract.admin, 1, 1000n);
    const result = mockContract.mint(mockContract.admin, "ST2CY5...", 500n, 1);
    expect(result).toEqual({ value: true });
    expect(mockContract.balances.get("ST2CY5...")).toBe(500n);
    expect(mockContract.totalSupply).toBe(500n);
  });

  it("should prevent minting over project max supply", () => {
    mockContract.setProjectMaxSupply(mockContract.admin, 1, 1000n);
    const result = mockContract.mint(mockContract.admin, "ST2CY5...", 1500n, 1);
    expect(result).toEqual({ error: 103 });
  });

  it("should burn tokens", () => {
    mockContract.setProjectMaxSupply(mockContract.admin, 1, 1000n);
    mockContract.mint(mockContract.admin, "ST2CY5...", 500n, 1);
    const result = mockContract.burn("ST2CY5...", 200n);
    expect(result).toEqual({ value: true });
    expect(mockContract.balances.get("ST2CY5...")).toBe(300n);
    expect(mockContract.totalSupply).toBe(300n);
  });

  it("should prevent burning with insufficient balance", () => {
    mockContract.setProjectMaxSupply(mockContract.admin, 1, 1000n);
    mockContract.mint(mockContract.admin, "ST2CY5...", 100n, 1);
    const result = mockContract.burn("ST2CY5...", 200n);
    expect(result).toEqual({ error: 101 });
  });

  it("should transfer tokens", () => {
    mockContract.setProjectMaxSupply(mockContract.admin, 1, 1000n);
    mockContract.mint(mockContract.admin, "ST2CY5...", 500n, 1);
    const result = mockContract.transfer("ST2CY5...", "ST3NB...", 200n);
    expect(result).toEqual({ value: true });
    expect(mockContract.balances.get("ST2CY5...")).toBe(300n);
    expect(mockContract.balances.get("ST3NB...")).toBe(200n);
  });

  it("should stake tokens", () => {
    mockContract.setProjectMaxSupply(mockContract.admin, 1, 1000n);
    mockContract.mint(mockContract.admin, "ST2CY5...", 500n, 1);
    const result = mockContract.stake("ST2CY5...", 200n, 1);
    expect(result).toEqual({ value: true });
    expect(mockContract.balances.get("ST2CY5...")).toBe(300n);
    expect(mockContract.stakedBalances.get("ST2CY5...")).toBe(200n);
    expect(mockContract.lockedTokens.get("ST2CY5...-1")).toBe(200n);
  });

  it("should unstake tokens", () => {
    mockContract.setProjectMaxSupply(mockContract.admin, 1, 1000n);
    mockContract.mint(mockContract.admin, "ST2CY5...", 500n, 1);
    mockContract.stake("ST2CY5...", 200n, 1);
    const result = mockContract.unstake("ST2CY5...", 100n, 1);
    expect(result).toEqual({ value: true });
    expect(mockContract.stakedBalances.get("ST2CY5...")).toBe(100n);
    expect(mockContract.balances.get("ST2CY5...")).toBe(400n);
    expect(mockContract.lockedTokens.get("ST2CY5...-1")).toBe(100n);
  });

  it("should prevent operations when paused", () => {
    mockContract.setPaused(mockContract.admin, true);
    expect(mockContract.transfer("ST2CY5...", "ST3NB...", 10n)).toEqual({ error: 104 });
    expect(mockContract.stake("ST2CY5...", 10n, 1)).toEqual({ error: 104 });
    expect(mockContract.unstake("ST2CY5...", 10n, 1)).toEqual({ error: 104 });
    expect(mockContract.burn("ST2CY5...", 10n)).toEqual({ error: 104 });
  });
});