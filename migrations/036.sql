-- Language exchange communities through Reddit search. Natives offering English fail the exchange rule.
INSERT INTO discovery_queries(source,phrase,lang,interval_min) VALUES
 ('apifyrs','subreddit:language_exchange english | subreddit:LanguageBuds english | subreddit:ExchangingLanguages english','en',120)
ON CONFLICT DO NOTHING;
