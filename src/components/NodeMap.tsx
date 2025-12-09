/**
 * NodeMap Component
 * Displays pNodes on a Leaflet map
 * TODO: Add clustering, popups, and interactive features
 */

'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { PNode } from '@/lib/api';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in Next.js
if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  });
}

interface NodeMapProps {
  nodes: PNode[];
  center?: [number, number];
  zoom?: number;
}

export function NodeMap({ nodes, center, zoom = 2 }: NodeMapProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Calculate center from nodes if not provided
  const mapCenter: [number, number] = center || (nodes.length > 0
    ? [nodes[0].location.lat, nodes[0].location.lng]
    : [0, 0]);

  if (!isMounted) {
    return (
      <div className="h-[500px] w-full rounded-lg border flex items-center justify-center bg-muted/50">
        <p className="text-muted-foreground">Loading map...</p>
      </div>
    );
  }

  return (
    <div className="h-[500px] w-full rounded-lg border overflow-hidden">
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        className="z-0"
        key={`map-${nodes.length}`}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {nodes.map((node) => (
          <Marker
            key={node.id}
            position={[node.location.lat, node.location.lng]}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold">{node.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {node.location.city || 'Unknown location'}
                </p>
                <p className="text-sm">Health: {node.health}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

