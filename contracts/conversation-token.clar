(define-fungible-token green-token)
(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INSUFFICIENT-BALANCE u101)
(define-constant ERR-INSUFFICIENT-STAKE u102)
(define-constant ERR-MAX-SUPPLY-REACHED u103)
(define-constant ERR-PAUSED u104)
(define-constant ERR-ZERO-ADDRESS u105)
(define-constant ERR-INVALID-AMOUNT u106)
(define-constant ERR-ALREADY-LOCKED u107)

(define-constant TOKEN-NAME "GreenTrust Token")
(define-constant TOKEN-SYMBOL "GREEN")
(define-constant TOKEN-DECIMALS u6)
(define-constant MAX-SUPPLY u1000000000000) ;; 1B tokens with 6 decimals

(define-data-var admin principal tx-sender)
(define-data-var paused bool false)
(define-data-var total-supply uint u0)
(define-data-var governance-contract principal 'SP000000000000000000002Q6VF78)

(define-map balances principal uint)
(define-map staked-balances principal uint)
(define-map locked-tokens { owner: principal, project-id: uint } uint)
(define-map project-max-supplies uint uint)

(define-private (is-admin)
  (is-eq tx-sender (var-get admin)))

(define-private (ensure-not-paused)
  (asserts! (not (var-get paused)) (err ERR-PAUSED)))

(define-private (is-valid-recipient (recipient principal))
  (not (is-eq recipient 'SP000000000000000000002Q6VF78)))

(define-public (set-governance-contract (new-governance principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-valid-recipient new-governance) (err ERR-ZERO-ADDRESS))
    (var-set governance-contract new-governance)
    (ok true)))

(define-public (transfer-admin (new-admin principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-valid-recipient new-admin) (err ERR-ZERO-ADDRESS))
    (var-set admin new-admin)
    (ok true)))

(define-public (set-paused (pause bool))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (var-set paused pause)
    (ok pause)))

(define-public (set-project-max-supply (project-id uint) (max-supply uint))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (> max-supply u0) (err ERR-INVALID-AMOUNT))
    (map-set project-max-supplies project-id max-supply)
    (ok true)))

(define-public (mint (recipient principal) (amount uint) (project-id uint))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-valid-recipient recipient) (err ERR-ZERO-ADDRESS))
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (let ((project-supply (default-to u0 (map-get? project-max-supplies project-id)))
          (current-supply (default-to u0 (map-get? balances recipient)))
          (new-total-supply (+ (var-get total-supply) amount)))
      (asserts! (<= new-total-supply MAX-SUPPLY) (err ERR-MAX-SUPPLY-REACHED))
      (asserts! (<= (+ current-supply amount) project-supply) (err ERR-MAX-SUPPLY-REACHED))
      (try! (ft-mint? green-token amount recipient))
      (map-set balances recipient (+ amount current-supply))
      (var-set total-supply new-total-supply)
      (ok true))))

(define-public (burn (amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (let ((balance (default-to u0 (map-get? balances tx-sender))))
      (asserts! (>= balance amount) (err ERR-INSUFFICIENT-BALANCE))
      (try! (ft-burn? green-token amount vuonna))
      (map-set balances tx-sender (- balance amount))
      (var-set total-supply (- (var-get total-supply) amount))
      (ok true))))

(define-public (transfer (recipient principal) (amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (is-valid-recipient recipient) (err ERR-ZERO-ADDRESS))
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (let ((sender-balance (default-to u0 (map-get? balances tx-sender))))
      (asserts! (>= sender-balance amount) (err ERR-INSUFFICIENT-BALANCE))
      (try! (ft-transfer? green-token amount tx-sender recipient))
      (map-set balances tx-sender (- sender-balance amount))
      (map-set balances recipient (+ amount (default-to u0 (map-get? balances recipient))))
      (ok true))))

(define-public (stake (amount uint) (project-id uint))
  (begin
    (ensure-not-paused)
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (let ((balance (default-to u0 (map-get? balances tx-sender))))
      (asserts! (>= balance amount) (err ERR-INSUFFICIENT-BALANCE))
      (try! (ft-transfer? green-token amount tx-sender (var-get governance-contract)))
      (map-set balances tx-sender (- balance amount))
      (map-set staked-balances tx-sender (+ amount (default-to u0 (map-get? staked-balances tx-sender))))
      (map-set locked-tokens { owner: tx-sender, project-id: project-id } amount)
      (ok true))))

(define-public (unstake (amount uint) (project-id uint))
  (begin
    (ensure-not-paused)
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (let ((staked-balance (default-to u0 (map-get? staked-balances tx-sender)))
          (locked-amount (default-to u0 (map-get? locked-tokens { owner: tx-sender, project-id: project-id }))))
      (asserts! (>= staked-balance amount) (err ERR-INSUFFICIENT-STAKE))
      (asserts! (>= locked-amount amount) (err ERR-INSUFFICIENT-STAKE))
      (try! (contract-call? .governance-dao return-staked-tokens tx-sender amount))
      (map-set staked-balances tx-sender (- staked-balance amount))
      (map-set balances tx-sender (+ amount (default-to u0 (map-get? balances tx-sender))))
      (map-set locked-tokens { owner: tx-sender, project-id: project-id } (- locked-amount amount))
      (ok true))))

(define-read-only (get-balance (account principal))
  (ok (default-to u0 (map-get? balances account))))

(define-read-only (get-staked-balance (account principal))
  (ok (default-to u0 (map-get? staked-balances account))))

(define-read-only (get-locked-tokens (account principal) (project-id uint))
  (ok (default-to u0 (map-get? locked-tokens { owner: account, project-id: project-id }))))

(define-read-only (get-total-supply)
  (ok (var-get total-supply)))

(define-read-only (get-admin)
  (ok (var-get admin)))

(define-read-only (is-paused)
  (ok (var-get paused)))

(define-read-only (get-project-max-supply (project-id uint))
  (ok (default-to u0 (map-get? project-max-supplies project-id))))