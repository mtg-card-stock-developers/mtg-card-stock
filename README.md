# mtg-card-stock

## Database Design

### 方針

- DB エンジンは **MySQL（InnoDB / utf8mb4 / `utf8mb4_unicode_ci`）** とし、ORM は Drizzle ORM（mysql-core）を使用します。既存の `apps/migraters/migrate-runner` のスキーマに沿います。PostgreSQL / pgvector は採用しません。
- テナント分離キーは **`communityId`（`Communities.id` INT）** です。Discord サーバー ID は `Communities.clientId`（BIGINT）に保持されます。
- 命名は既存に合わせて camelCase（`clientType` / `clientId` / `communityId` / `createdAt` など）とします。
- 本セクションは設計ドキュメントです。Orders / Shipments / Warehouses のマイグレーションは本 Issue では追加しません（下記 DDL は案）。

### データ区分

| 区分 | テーブル |
| :--- | :--- |
| マスタデータ | なし（Warehouses は Communities が持つトランザクションデータとして扱う） |
| トランザクションデータ | Orders（注文）、Shipments（積荷）、Warehouses（倉庫）、Messages（Discord 投稿・既存） |
| 対象外（新規定義なし） | 先方（取引相手）、ユーザー（既存 Users を参照するのみ） |

権限（commands / roles / custom_roles）と機能トグル（bot_features / feature_toggles）、マイグレーション管理（`migration_metadata`）は本設計の対象外です。

### ER 図

```mermaid
erDiagram
    Communities ||--o{ Channels : has
    Communities ||--o{ Users : has
    Communities ||--o{ Messages : has
    Channels ||--o{ Messages : has
    Users ||--o{ Messages : posts
    Communities ||--o{ Orders : has
    Communities ||--o{ Warehouses : has
    Communities ||--o{ Shipments : has
    Messages |o--o| Orders : "0..1 : 1（スレッド親）"
    Messages |o--o| Shipments : "0..1 : 1（スレッド配下）"
    Orders ||--o{ Shipments : "1 : n"
    Warehouses |o--o{ Shipments : "1 : n"

    Communities {
        INT id PK
        INT clientType
        BIGINT clientId "Discord サーバー ID"
    }
    Channels {
        INT id PK
        INT communityId FK
        BIGINT clientId
        INT channelType
    }
    Users {
        INT id PK
        INT communityId FK
        BIGINT clientId
        INT userType
    }
    Messages {
        INT id PK
        INT communityId FK
        INT channelId FK
        INT userId FK
        BIGINT clientId "Discord メッセージ ID"
    }
    Orders {
        INT id PK
        INT communityId FK
        INT messageId FK "NULL 可 / UNIQUE"
        INT status
    }
    Shipments {
        INT id PK
        INT communityId FK
        INT orderId FK
        INT warehouseId FK "NULL 可"
        INT messageId FK "NULL 可 / UNIQUE"
        INT status
    }
    Warehouses {
        INT id PK
        INT communityId FK
        VARCHAR name
    }
```

### 既存テーブル（main）

共通カラム: `id INT AUTO_INCREMENT PK`、`clientType INT NOT NULL`、`clientId BIGINT NOT NULL`、`batchStatus INT NOT NULL`、`createdAt` / `updatedAt DATETIME NOT NULL`、`deletedAt DATETIME NULL`（論理削除）。

| テーブル | 追加カラム | UNIQUE | INDEX / FK |
| :--- | :--- | :--- | :--- |
| Communities | なし | `(clientType, clientId)` | なし |
| Channels | `channelType INT`、`communityId INT` | `(clientType, clientId, communityId)` | `communityId`、FK→Communities |
| Roles | `communityId INT` | `(clientType, clientId, communityId)` | `communityId`、FK→Communities |
| Users | `userType INT`、`communityId INT` | `(clientType, clientId, communityId)` | `communityId`、FK→Communities |
| Messages | `communityId` / `channelId` / `userId` INT（すべて NOT NULL） | `(clientType, clientId, communityId)` | `communityId` / `userId` / `channelId`、各 FK |

### 新規テーブル（案）

各テーブルは `deletedAt` を持たない最小構成です。必要に応じて既存と同様の論理削除を検討します。

```sql
CREATE TABLE Warehouses (
    id          INT          NOT NULL AUTO_INCREMENT,
    communityId INT          NOT NULL,
    name        VARCHAR(255) NOT NULL,
    address     VARCHAR(512) DEFAULT NULL,
    createdAt   DATETIME     NOT NULL,
    updatedAt   DATETIME     NOT NULL,
    PRIMARY KEY (id),
    KEY idx_warehouses_community (communityId),
    CONSTRAINT fk_warehouses_community FOREIGN KEY (communityId) REFERENCES Communities (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE Orders (
    id          INT      NOT NULL AUTO_INCREMENT,
    communityId INT      NOT NULL,
    messageId   INT      DEFAULT NULL,
    status      INT      NOT NULL,
    createdAt   DATETIME NOT NULL,
    updatedAt   DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_orders_message (messageId),
    KEY idx_orders_community_status (communityId, status),
    CONSTRAINT fk_orders_community FOREIGN KEY (communityId) REFERENCES Communities (id),
    CONSTRAINT fk_orders_message FOREIGN KEY (messageId) REFERENCES Messages (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE Shipments (
    id          INT          NOT NULL AUTO_INCREMENT,
    communityId INT          NOT NULL,
    orderId     INT          NOT NULL,
    warehouseId INT          DEFAULT NULL,
    messageId   INT          DEFAULT NULL,
    status      INT          NOT NULL,
    postalCode  VARCHAR(16)  DEFAULT NULL,
    address     VARCHAR(512) DEFAULT NULL,
    createdAt   DATETIME     NOT NULL,
    updatedAt   DATETIME     NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_shipments_message (messageId),
    KEY idx_shipments_community_status (communityId, status),
    KEY idx_shipments_order (orderId),
    KEY idx_shipments_warehouse (warehouseId),
    CONSTRAINT fk_shipments_community FOREIGN KEY (communityId) REFERENCES Communities (id),
    CONSTRAINT fk_shipments_order FOREIGN KEY (orderId) REFERENCES Orders (id),
    CONSTRAINT fk_shipments_warehouse FOREIGN KEY (warehouseId) REFERENCES Warehouses (id),
    CONSTRAINT fk_shipments_message FOREIGN KEY (messageId) REFERENCES Messages (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- Orders ↔ Messages、Shipments ↔ Messages はいずれも 0..1 : 1（`Orders.messageId` / `Shipments.messageId` は NULL 可かつ UNIQUE）。Orders の投稿をスレッドの親とし、その配下に各 Shipments の投稿を作成して Discord 上で管理します（スレッドの親子関係は Discord 側で保持するため、DB には Orders の `messageId` を持たせるだけで足ります）。
- Orders 1 : n Shipments、Warehouses 1 : n Shipments（いずれも中間テーブルなし）。
- Orders と Shipments の両方に `status` を持たせます。紐づく全 Shipments が完了（到着）になった時点で Orders の `status` を完了に更新します。
- 積荷は住所が未設定の場合があるため、Shipments の住所系カラム（`postalCode` / `address`）と `warehouseId` は **NULL 許容**です。

### 業務フローとステータス遷移（案）

| # | 業務フロー | 更新対象 / ステータス（案） | 投稿（Messages）の作成・更新 |
| :-: | :--- | :--- | :--- |
| 1 | 商品の購入 | Orders 作成（`status`: 注文済み） | 注文の投稿（スレッドの親）を Discord に作成し、Messages に登録して `Orders.messageId` を設定 |
| 2 | 商品の発送 | Shipments 作成（`status`: 発送済み） | 注文の投稿のスレッド配下に積荷の投稿を作成し、Messages に登録して `Shipments.messageId` を設定 |
| 3 | 先方の個人情報の記入 | Shipments の住所系カラムを更新（`status`: 住所記入済み） | 積荷の投稿を更新（住所そのものは投稿に載せない） |
| 4 | 商品が倉庫に到着 | Shipments.`warehouseId` を設定（`status`: 倉庫到着） | 積荷の投稿を更新（倉庫到着を通知） |
| 5 | 税関の申告 | Shipments（`status`: 税関申告済み） | 積荷の投稿を更新 |
| 6 | 税金と送料の支払い | Shipments（`status`: 支払い済み） | 積荷の投稿を更新 |
| 7 | 商品の到着 | Shipments（`status`: 到着）。全 Shipments が到着になった時点で Orders（`status`: 完了）に更新 | 積荷の投稿を更新。Orders が完了になった時点で注文の投稿も更新 |

投稿データの作成フロー（案）:

1. Bot が Discord に投稿を作成し、返却された Discord メッセージ ID を `Messages.clientId` として、`communityId` / `channelId` / `userId` とともに Messages に登録します。
2. 登録した `Messages.id` を `Orders.messageId`（手順 1）または `Shipments.messageId`（手順 2）に設定します。
3. 以降のステータス更新時は、紐づく投稿を編集して最新の状態を反映します。投稿の作成に失敗した場合は `messageId` を NULL のままにでき（0..1 : 1）、後から再作成して紐づけられます。

ステータス値の詳細は未確定で、実装時にレビューします。

### 「誰の輸送物が倉庫に届いたか」の追跡

購入時の注文 ID と倉庫 ID は Shipments で紐づきます。積荷 → 注文 → 投稿 → ユーザーを辿って依頼者を特定します。

```sql
SELECT w.name      AS warehouse,
       s.id        AS shipmentId,
       o.id        AS orderId,
       om.clientId AS orderDiscordMessageId,
       u.clientId  AS discordUserId
FROM Shipments s
JOIN Orders o         ON o.id = s.orderId
JOIN Warehouses w     ON w.id = s.warehouseId
LEFT JOIN Messages om ON om.id = o.messageId
LEFT JOIN Users u     ON u.id = om.userId
WHERE s.communityId = ?
  AND s.warehouseId IS NOT NULL;
```

### インデックス方針

- 検索は `communityId` を先頭にした複合インデックス（例: `(communityId, status)`）とします。
- 外部キー列（`orderId` / `warehouseId` など）には FK 用インデックスを付与します。

### 個人情報の保持・削除方針（未確定）

先方の個人情報（住所など）の保持期間・削除方針は未確定です。案として、一定期間（例: 90 日）経過後に論理削除ではなく物理削除する方針を検討しています。

### 将来拡張

カード在庫・EC 連携などのテーブルを追加する場合も、すべて `communityId` を持たせ、コミュニティ（テナント）単位でデータを分離します。
