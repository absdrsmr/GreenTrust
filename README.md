# GreenTrust

A blockchain-powered platform for tokenized conservation efforts and decentralized environmental governance, ensuring transparent funding, verifiable outcomes, and community-driven decision-making for environmental projects.

---

## Overview

GreenTrust is a decentralized platform that enables communities, organizations, and individuals to fund, manage, and verify conservation projects such as reforestation, wildlife protection, or plastic waste reduction. By tokenizing conservation efforts and using decentralized governance, the platform ensures funds are used effectively, outcomes are verifiable, and participants are incentivized.

The system consists of three smart contracts built with Clarity:

1. **Conservation Token Contract** – Issues and manages tokens representing contributions to conservation projects.
2. **Governance DAO Contract** – Enables community-driven decision-making for project funding and execution.
3. **Outcome Verification Contract** – Verifies conservation outcomes using oracle data and distributes rewards.

---

## Problem Addressed

Traditional conservation efforts often face:
- **Lack of Transparency**: Donors cannot easily track how funds are used or whether projects achieve promised outcomes.
- **Centralized Control**: Decision-making is often controlled by a few organizations, limiting community input.
- **Inefficient Funding**: High administrative costs and intermediaries reduce the funds reaching actual conservation work.
- **Lack of Incentives**: Donors and local communities are rarely rewarded for their contributions.

GreenTrust solves these issues by:
- Tokenizing contributions to ensure transparency and traceability.
- Using a DAO for decentralized governance, giving stakeholders a voice.
- Verifying outcomes via oracles to ensure accountability.
- Rewarding donors and local responders with tokens to incentivize participation.

---

## Features

- **Conservation Tokens**: Tokens issued to donors and local responders, representing their contributions and redeemable for rewards or governance rights.
- **Decentralized Governance**: A DAO where token holders vote on project proposals, funding allocation, and execution plans.
- **Verifiable Outcomes**: Integration with oracles (e.g., satellite data for reforestation or IoT for waste tracking) to confirm project success.
- **Reward System**: Tokens distributed to donors and responders based on verified contributions and outcomes.
- **Transparent Fund Tracking**: All transactions and fund allocations recorded on-chain for public auditability.

---

## Smart Contracts

### Conservation Token Contract
- **Purpose**: Manages the issuance, transfer, and redemption of conservation tokens (GREEN).
- **Key Functions**:
  - Mint tokens for donors based on their contributions.
  - Allow token transfers for trading or redemption.
  - Burn tokens upon redemption for rewards (e.g., carbon credits or project perks).
  - Stake tokens for governance rights in the DAO.
- **Features**:
  - Token supply capped per project to prevent inflation.
  - Staking mechanism to incentivize long-term participation.
  - Transparent ledger of token issuance and usage.

### Governance DAO Contract
- **Purpose**: Facilitates decentralized decision-making for conservation projects.
- **Key Functions**:
  - Submit proposals for new conservation projects (e.g., reforestation in a specific region).
  - Vote on proposals using staked GREEN tokens (weighted by stake).
  - Execute approved proposals by releasing funds from the treasury.
- **Features**:
  - Quorum and voting period management to ensure fair participation.
  - On-chain execution of approved proposals via smart contract automation.
  - Publicly auditable voting records.

### Outcome Verification Contract
- **Purpose**: Verifies conservation outcomes and distributes rewards.
- **Key Functions**:
  - Integrate with oracles to verify project milestones (e.g., number of trees planted, plastic collected).
  - Distribute GREEN tokens to donors and local responders based on verified outcomes.
  - Lock funds until milestones are met to ensure accountability.
- **Features**:
  - Secure oracle integration for tamper-proof data (e.g., satellite imagery for reforestation).
  - Automated reward distribution based on predefined criteria.
  - Transparent logs of verified outcomes and payouts.

---

## Example Workflow
1. **Donation**: An individual donates 100 STX to a reforestation project via the platform.
2. **Token Issuance**: The Conservation Token Contract mints 100 GREEN tokens proportional to the donation.
3. **Governance**: The donor stakes their GREEN tokens in the Governance DAO Contract to vote on how funds are allocated (e.g., choosing a reforestation site).
4. **Project Execution**: Approved funds are released to local responders (e.g., a community planting trees).
5. **Verification**: The Outcome Verification Contract receives satellite data confirming 1,000 trees planted.
6. **Rewards**: Donors and responders receive additional GREEN tokens as rewards, redeemable for carbon credits or other perks.

---

## Installation

1. Install [Clarinet CLI](https://docs.hiro.so/clarinet/getting-started).
2. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/greentrust.git
   ```
3. Run tests:
   ```bash
   clarinet test
   ```
4. Deploy contracts:
   ```bash
   clarinet deploy
   ```

---

## Usage

Each smart contract operates independently but integrates with others for a cohesive conservation ecosystem. Refer to individual contract documentation for function calls, parameters, and usage examples.

### Example Clarity Code Snippets

#### Conservation Token Contract
```clarity
(define-fungible-token green-token)
(define-data-var total-supply uint u0)

(define-public (mint (recipient principal) (amount uint))
  (begin
    (asserts! (is-authorized-caller) (err u401))
    (try! (ft-mint? green-token amount recipient))
    (var-set total-supply (+ (var-get total-supply) amount))
    (ok true)
  )
)

(define-public (stake-tokens (amount uint))
  (begin
    (try! (ft-transfer? green-token amount tx-sender (contract-address "governance-dao")))
    (ok true)
  )
)
```

#### Governance DAO Contract
```clarity
(define-map proposals uint { proposer: principal, votes: uint, active: bool })
(define-data-var proposal-count uint u0)

(define-public (submit-proposal (description (string-ascii 256)))
  (let ((proposal-id (var-get proposal-count)))
    (map-set proposals proposal-id { proposer: tx-sender, votes: u0, active: true })
    (var-set proposal-count (+ proposal-id u1))
    (ok proposal-id)
  )
)

(define-public (vote (proposal-id uint) (amount uint))
  (begin
    (asserts! (is-proposal-active proposal-id) (err u404))
    (try! (contract-call? .conservation-token stake-tokens amount))
    (map-set proposals proposal-id
      (merge (unwrap-panic (map-get? proposals proposal-id))
        { votes: (+ (get votes (unwrap-panic (map-get? proposals proposal-id))) amount) }))
    (ok true)
  )
)
```

#### Outcome Verification Contract
```clarity
(define-map outcomes uint { project-id: uint, verified: bool, reward-amount: uint })
(define-data-var oracle principal 'SP000000000000000000002Q6VF78)

(define-public (verify-outcome (project-id uint) (data (string-ascii 256)))
  (begin
    (asserts! (is-eq tx-sender (var-get oracle)) (err u401))
    (map-set outcomes project-id { project-id: project-id, verified: true, reward-amount: u100 })
    (try! (contract-call? .conservation-token mint tx-sender u100))
    (ok true)
  )
)
```

---

## License

MIT License
