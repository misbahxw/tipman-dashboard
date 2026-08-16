"use client";

import { useEffect, useRef } from "react";
import type { Store } from "../page";
import type { Map as LeafletMap, LayerGroup } from "leaflet";

type Point = { lat: number; lng: number };

type Props = {
  stores: Store[];
  selectedId: number;
  customerPoint: Point;
  pickMode: "delivery" | "store";
  distance: number;
  onSelectStore: (id: number) => void;
  onPickPoint: (point: Point) => void;
};

const TELKOM_UNIVERSITY: [number, number] = [-6.9732, 107.6303];

export default function OpenStreetMap({
  stores,
  selectedId,
  customerPoint,
  pickMode,
  distance,
  onSelectStore,
  onPickPoint,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const pickHandlerRef = useRef(onPickPoint);

  useEffect(() => {
    pickHandlerRef.current = onPickPoint;
  }, [onPickPoint]);

  useEffect(() => {
    let cancelled = false;

    async function initialiseMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: TELKOM_UNIVERSITY,
        zoom: 15,
        minZoom: 13,
        maxZoom: 19,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);
      const layers = L.layerGroup().addTo(map);
      map.on("click", (event) => {
        pickHandlerRef.current({
          lat: Number(event.latlng.lat.toFixed(6)),
          lng: Number(event.latlng.lng.toFixed(6)),
        });
      });

      mapRef.current = map;
      layerRef.current = layers;
    }

    initialiseMap();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function drawMarkers() {
      const map = mapRef.current;
      const layers = layerRef.current;
      if (!map || !layers) return;
      const L = await import("leaflet");
      if (cancelled) return;
      layers.clearLayers();

      stores.forEach((store) => {
        const selected = store.id === selectedId;
        const marker = L.circleMarker([store.latitude, store.longitude], {
          radius: selected ? 12 : 9,
          color: "#ffffff",
          weight: 3,
          fillColor: store.color,
          fillOpacity: 1,
        }).addTo(layers);
        marker.bindTooltip(store.name, {
          permanent: selected,
          direction: "top",
          offset: [0, -10],
          className: "tipman-map-tooltip",
        });
        marker.on("click", (event) => {
          L.DomEvent.stopPropagation(event);
          onSelectStore(store.id);
        });
      });

      L.circleMarker([customerPoint.lat, customerPoint.lng], {
        radius: 10,
        color: "#ffffff",
        weight: 3,
        fillColor: "#17152a",
        fillOpacity: 1,
      })
        .bindTooltip("Titik antar", {
          permanent: true,
          direction: "bottom",
          offset: [0, 10],
          className: "tipman-map-tooltip customer",
        })
        .addTo(layers);
    }

    drawMarkers();
    return () => {
      cancelled = true;
    };
  }, [stores, selectedId, customerPoint, onSelectStore]);

  return (
    <div className={`osm-shell ${pickMode === "store" ? "store-pick-mode" : ""}`}>
      <div className="map-pick-hint">
        ⌖ {pickMode === "store"
          ? "Klik lokasi toko yang belum tersedia"
          : "Klik peta untuk menentukan titik antar"}
      </div>
      <div ref={containerRef} className="osm-map" aria-label="Peta OpenStreetMap sekitar Telkom University" />
      <div className="distance-pill">↝ {distance} km · sekitar {Math.ceil(distance * 5 + 10)} menit</div>
    </div>
  );
}
