import { getGaId, trackEvent } from "../lib/analytics";

describe("getGaId", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  });

  it("returns undefined when unset", () => {
    expect(getGaId()).toBeUndefined();
  });

  it("returns a valid measurement ID", () => {
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-ABC123XYZ";
    expect(getGaId()).toBe("G-ABC123XYZ");
  });

  it("rejects malformed IDs", () => {
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-ABC'); alert(1); ('";
    expect(getGaId()).toBeUndefined();
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "UA-12345-1";
    expect(getGaId()).toBeUndefined();
  });
});

describe("trackEvent", () => {
  const g = globalThis as { window?: { gtag?: jest.Mock } };

  beforeEach(() => {
    jest.useFakeTimers();
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-TEST123";
    g.window = {};
  });

  afterEach(() => {
    jest.useRealTimers();
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    delete g.window;
  });

  it("sends immediately when gtag is ready", () => {
    g.window!.gtag = jest.fn();
    trackEvent("generate_lead", { verification_required: true });
    expect(g.window!.gtag).toHaveBeenCalledWith("event", "generate_lead", {
      verification_required: true,
    });
  });

  it("waits for gtag to initialize before sending", () => {
    trackEvent("email_verified");
    jest.advanceTimersByTime(300);
    const gtag = jest.fn();
    g.window!.gtag = gtag;
    jest.advanceTimersByTime(100);
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith("event", "email_verified", undefined);
  });

  it("gives up if gtag never loads (e.g. ad blocker)", () => {
    trackEvent("email_verified");
    jest.advanceTimersByTime(20_000);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("is a no-op when GA is not configured", () => {
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    g.window!.gtag = jest.fn();
    trackEvent("generate_lead");
    expect(g.window!.gtag).not.toHaveBeenCalled();
  });
});
