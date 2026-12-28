-- The provider's billing cycle can straddle two calendar months. Keep the
-- last hold and the verified end of its cycle with the shared Apify balance.
ALTER TABLE api_usage ADD COLUMN apify_held_at timestamptz,
                      ADD COLUMN apify_cycle_end timestamptz;
