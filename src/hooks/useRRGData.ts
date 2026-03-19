import { useCallback, useEffect, useState } from "react";

type SectorPoint = { rsRatio: number; rsMomentum: number };
type Sector = {
  name: string;
  symbol: string;
  trail: SectorPoint[];
};

type RRGApiResponse = {
  sectors?: Sector[];
  lastUpdated?: string;
  error?: string;
};

const RRG_API_PATH = "/api/rrg.php";

function isValidSectorPoint(value: unknown): value is SectorPoint {
  if (!value || typeof value !== "object") return false;

  const point = value as Partial<SectorPoint>;
  return typeof point.rsRatio === "number" && Number.isFinite(point.rsRatio) && typeof point.rsMomentum === "number" && Number.isFinite(point.rsMomentum);
}

function normalizeSector(value: unknown): Sector | null {
  if (!value || typeof value !== "object") return null;

  const sector = value as Partial<Sector>;
  if (typeof sector.name !== "string" || typeof sector.symbol !== "string" || !Array.isArray(sector.trail)) {
    return null;
  }

  const trail = sector.trail.filter(isValidSectorPoint);
  if (trail.length === 0) {
    return null;
  }

  return {
    name: sector.name,
    symbol: sector.symbol,
    trail,
  };
}

async function fetchRRGData() {
  const response = await fetch(RRG_API_PATH, {
    headers: {
      Accept: "application/json",
    },
  });

  const contentType = response.headers.get("content-type") || "";
  const bodyText = await response.text();

  if (!contentType.includes("application/json")) {
    if (bodyText.trimStart().startsWith("<?php")) {
      throw new Error("Raw PHP was returned instead of JSON. In local dev, start the Vite server so the RRG middleware can handle /api/rrg.php, or use a PHP-enabled host in production.");
    }

    throw new Error(`Unexpected RRG API response (${response.status}).`);
  }

  const payload = (JSON.parse(bodyText) as RRGApiResponse) || {};

  if (!response.ok) {
    throw new Error(payload.error || `RRG request failed (${response.status})`);
  }

  const sectors = Array.isArray(payload.sectors) ? (payload.sectors.map(normalizeSector).filter(Boolean) as Sector[]) : [];

  if (sectors.length === 0) {
    throw new Error("RRG API returned no sector data.");
  }

  return {
    sectors,
    lastUpdated: payload.lastUpdated ? new Date(payload.lastUpdated) : null,
  };
}

export function useRRGData() {
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const payload = await fetchRRGData();
      setSectors(payload.sectors);
      setLastUpdated(payload.lastUpdated ?? new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load RRG data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return { sectors, loading, error, lastUpdated, fetchData };
}

export type { Sector, SectorPoint };
