export type HistoricalRate = {
  fromCurrency: string;
  toCurrency: string;
  requestedDate: string;
  effectiveRateDate: string;
  rate: number;
  provider: string;
  retrievedAt: string;
};

export interface ExchangeRateProvider {
  getHistoricalRate(fromCurrency: string, toCurrency: string, date: string): Promise<HistoricalRate>;
}

export class ExchangeRateHostProvider implements ExchangeRateProvider {
  async getHistoricalRate(fromCurrency: string, toCurrency: string, date: string): Promise<HistoricalRate> {
    const apiKey = process.env.EXCHANGE_RATE_API_KEY;
    const base = "https://api.exchangerate.host";
    const url = new URL(`${base}/${date}`);
    url.searchParams.set("base", fromCurrency);
    url.searchParams.set("symbols", toCurrency);
    if (apiKey) url.searchParams.set("access_key", apiKey);

    const response = await fetch(url, { next: { revalidate: 60 * 60 * 24 } });
    if (!response.ok) throw new Error(`Exchange-rate provider failed with ${response.status}`);
    const payload = await response.json();
    const rate = Number(payload?.rates?.[toCurrency]);
    if (!Number.isFinite(rate) || rate <= 0) throw new Error("Exchange-rate provider returned no usable rate");

    return {
      fromCurrency,
      toCurrency,
      requestedDate: date,
      effectiveRateDate: payload.date ?? date,
      rate,
      provider: "exchangerate.host",
      retrievedAt: new Date().toISOString()
    };
  }
}

export class MockExchangeRateProvider implements ExchangeRateProvider {
  async getHistoricalRate(fromCurrency: string, toCurrency: string, date: string): Promise<HistoricalRate> {
    return {
      fromCurrency,
      toCurrency,
      requestedDate: date,
      effectiveRateDate: date,
      rate: fromCurrency === "USD" && toCurrency === "MYR" ? 4.5 : 1 / 4.5,
      provider: "mock",
      retrievedAt: new Date().toISOString()
    };
  }
}

export function getExchangeRateProvider(): ExchangeRateProvider {
  if (process.env.EXCHANGE_RATE_PROVIDER === "mock") return new MockExchangeRateProvider();
  return new ExchangeRateHostProvider();
}
