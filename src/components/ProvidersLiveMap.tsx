"use client";

import React, { useEffect, useRef, useState } from "react";
import { Box, Button, Card, Flex, HStack, Text, Badge } from "@chakra-ui/react";
import { MapPin, RefreshCw } from "lucide-react";

declare global {
  interface Window {
    L?: any;
  }
}

interface ProviderPin {
  id: string;
  name?: string;
  phone?: string;
  isOnline?: boolean;
  status?: string;
  rating?: number;
  totalJobs?: number;
  currentLat?: number | null;
  currentLng?: number | null;
  updatedAt?: string | null;
}

function loadLeaflet(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.L) return Promise.resolve(window.L);

  return new Promise((resolve, reject) => {
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    const existing = document.getElementById("leaflet-js") as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(window.L));
      existing.addEventListener("error", () => reject(new Error("Failed to load map")));
      return;
    }

    const script = document.createElement("script");
    script.id = "leaflet-js";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error("Failed to load map library"));
    document.head.appendChild(script);
  });
}

export default function ProvidersLiveMap({
  providers,
  onRefresh,
}: {
  providers: ProviderPin[];
  onRefresh?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);
  const [mapError, setMapError] = useState<string>("");

  const locatedProviders = providers.filter(
    (p) =>
      typeof p.currentLat === "number" &&
      typeof p.currentLng === "number" &&
      Number.isFinite(p.currentLat) &&
      Number.isFinite(p.currentLng)
  );

  useEffect(() => {
    let active = true;
    loadLeaflet()
      .then((L) => {
        if (!active || !containerRef.current || mapRef.current) return;
        const map = L.map(containerRef.current, {
          center: [20.1844, 79.9958],
          zoom: 12,
        });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
          maxZoom: 19,
        }).addTo(map);
        layerGroupRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;
      })
      .catch((err) => {
        if (active) setMapError(err instanceof Error ? err.message : "Could not initialize map");
      });

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!L || !map || !group) return;

    group.clearLayers();
    if (locatedProviders.length === 0) return;

    const bounds = L.latLngBounds([]);
    for (const p of locatedProviders) {
      const lat = p.currentLat as number;
      const lng = p.currentLng as number;
      const online = p.isOnline !== false && p.status === "active";
      const color = online ? "#22C55E" : "#94A3B8";
      const safeName = (p.name || "Provider").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const safePhone = (p.phone || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");

      const icon = L.divIcon({
        className: "shrawasti-provider-pin",
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
            <div style="background:#0F1A10;color:#FFFFFF;border:1px solid ${color};padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,0.35);margin-bottom:4px;">
              <span style="display:inline-block;width:7px;height:7px;border-radius:999px;background:${color};margin-right:5px;"></span>${safeName}
            </div>
            <div style="width:14px;height:14px;border-radius:999px;background:${color};border:3px solid #FFFFFF;box-shadow:0 3px 8px rgba(0,0,0,0.4);"></div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([lat, lng], { icon });
      const updatedLabel = p.updatedAt
        ? new Date(p.updatedAt).toLocaleString("en-IN")
        : "Unknown";
      marker.bindPopup(
        `<div style="font-family:sans-serif;min-width:160px;">
          <strong>${safeName}</strong><br/>
          <span>${safePhone}</span><br/>
          <span>Status: <b>${online ? "Online" : "Offline"}</b></span><br/>
          <span>Jobs: ${p.totalJobs ?? 0} · ★ ${Number(p.rating ?? 5).toFixed(1)}</span><br/>
          <small>Updated: ${updatedLabel}</small>
        </div>`
      );
      marker.addTo(group);
      bounds.extend([lat, lng]);
    }

    if (locatedProviders.length === 1) {
      map.setView(
        [locatedProviders[0].currentLat, locatedProviders[0].currentLng],
        14
      );
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [locatedProviders]);

  return (
    <Card.Root
      bg="#143024"
      borderColor="rgba(255, 255, 255, 0.12)"
      borderWidth="1px"
      borderRadius="2xl"
      p="4"
    >
      <Flex justify="space-between" align="center" mb="3" wrap="wrap" gap="2">
        <HStack gap="2">
          <MapPin size={16} color="#4ADE80" />
          <Text fontSize="14px" fontWeight="700" color="#FFFFFF">
            Live Crew Map
          </Text>
          <Badge colorPalette="green" variant="solid">
            {locatedProviders.length} / {providers.length} pinned
          </Badge>
        </HStack>
        {onRefresh && (
          <Button
            size="xs"
            bg="#1A6B3C"
            color="#FFFFFF"
            onClick={onRefresh}
          >
            <RefreshCw size={12} style={{ marginRight: "6px" }} />
            Refresh Map
          </Button>
        )}
      </Flex>

      {mapError ? (
        <Box p="6" textAlign="center" color="red.300" fontSize="13px">
          {mapError}
        </Box>
      ) : (
        <Box
          ref={containerRef}
          w="100%"
          h="380px"
          borderRadius="xl"
          overflow="hidden"
          bg="#0F1A10"
        />
      )}

      {locatedProviders.length === 0 && !mapError && (
        <Text fontSize="12px" color="#C5D0DC" mt="2">
          No technicians have shared GPS coordinates yet. Pins appear automatically once a provider syncs location in the app.
        </Text>
      )}
    </Card.Root>
  );
}
