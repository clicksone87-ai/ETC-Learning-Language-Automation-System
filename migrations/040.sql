-- Tavily answered 429 seconds after it searched back to back. Once a minute ran clean for hours.
UPDATE source_configs SET interval_min=1 WHERE source='tavily';
