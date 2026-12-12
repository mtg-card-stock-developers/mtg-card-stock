CREATE DATABASE IF NOT EXISTS mtg_card_stock_auth;
CREATE DATABASE IF NOT EXISTS mtg_card_stock_identity;
CREATE DATABASE IF NOT EXISTS mtg_card_stock_feature;

GRANT ALL PRIVILEGES ON mtg_card_stock_auth.* TO 'mtg_card_stock'@'%';
GRANT ALL PRIVILEGES ON mtg_card_stock_identity.* TO 'mtg_card_stock'@'%';
GRANT ALL PRIVILEGES ON mtg_card_stock_feature.* TO 'mtg_card_stock'@'%';
FLUSH PRIVILEGES;
