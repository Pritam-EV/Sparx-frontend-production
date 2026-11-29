
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import L from "leaflet";

import {
  MapContainer,
  TileLayer,
  Marker,
  ZoomControl,
  useMap,
} from "react-leaflet";

import MarkerClusterGroup from "react-leaflet-cluster";

import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.Default.css";

// ======================================================
// CONFIGURATION
// ======================================================

const THEME_STORAGE_KEY = "viz_map_theme";

const CARTO_API_KEY =
  process.env.REACT_APP_CARTO_API_KEY || "";

const MAP_BASE_STYLES = {
  light:
    "https://{s}.basemaps.cartocdn.com/rastertiles/light_nolabels/{z}/{x}/{y}{r}.png",
  dark:
    "https://{s}.basemaps.cartocdn.com/rastertiles/dark_nolabels/{z}/{x}/{y}{r}.png",
};

const MAP_LABEL_STYLES = {
  light:
    "https://{s}.basemaps.cartocdn.com/rastertiles/light_only_labels/{z}/{x}/{y}{r}.png",
  dark:
    "https://{s}.basemaps.cartocdn.com/rastertiles/dark_only_labels/{z}/{x}/{y}{r}.png",
};

const MAP_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>';

const getTileUrl = (styles, theme) => {
  const url = styles[theme] || styles.light;

  return CARTO_API_KEY
    ? `${url}?key=${encodeURIComponent(CARTO_API_KEY)}`
    : url;
};

// ======================================================
// THEME
// ======================================================

const getSystemTheme = () => {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)")
    .matches
    ? "dark"
    : "light";
};

const getInitialTheme = () => {
  if (typeof window === "undefined") return "light";

  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);

    if (saved === "dark" || saved === "light") {
      return saved;
    }
  } catch (error) {
    console.warn("[VIZ Map] Unable to read theme:", error);
  }

  return getSystemTheme();
};

// ======================================================
// DEVICE STATUS
// ======================================================

const getDeviceColor = (status) => {
  if (status === "Available") return "#04BFBF";
  if (status === "Occupied") return "#F2A007";

  return "#888888";
};

const getNormalizedStatus = (status) => {
  if (status === "Available") return "available";
  if (status === "Occupied") return "occupied";

  return "offline";
};

// ======================================================
// INDIVIDUAL CHARGER ICON
// ======================================================

const createDeviceIcon = (device) => {
  const color = getDeviceColor(device.status);
  const status = getNormalizedStatus(device.status);

  const html = `
    <div class="viz-device-marker">
      <div
        class="viz-device-marker-inner viz-marker-${status}"
        role="img"
        aria-label="${status} charger"
      >
        <div class="viz-device-marker-core">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M13.2 2.5L5.5 13h5.2l-.8 8.5L18.5 10h-5.3V2.5Z"
              fill="${color}"
              stroke="${color}"
              stroke-width="1.1"
              stroke-linejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  `;

  const icon = L.divIcon({
    html,
    className: "viz-device-marker-host",
    iconSize: [48, 48],
    iconAnchor: [24, 24],
  });

  // Store status on the icon so cluster creation can
  // calculate the status composition of its children.
  icon.options.vizStatus = status;

  return icon;
};

// ======================================================
// PREMIUM CLUSTER ICON
// ======================================================

const createClusterIcon = (cluster) => {
  const childMarkers = cluster.getAllChildMarkers();
  const total = childMarkers.length;

  let available = 0;
  let occupied = 0;
  let offline = 0;

  childMarkers.forEach((marker) => {
    const status =
      marker.options?.icon?.options?.vizStatus || "offline";

    if (status === "available") {
      available += 1;
    } else if (status === "occupied") {
      occupied += 1;
    } else {
      offline += 1;
    }
  });

  const availablePct = (available / total) * 100;
  const occupiedPct = (occupied / total) * 100;
  const offlinePct = (offline / total) * 100;

  const gradient = `
    conic-gradient(
      #04BFBF 0% ${availablePct}%,
      #F2A007 ${availablePct}% ${availablePct + occupiedPct}%,
      #888888 ${availablePct + occupiedPct}% 100%
    )
  `;

  const size =
    total >= 100 ? 68 :
    total >= 20 ? 64 :
    58;

  const html = `
    <div
      class="viz-cluster-shell"
      style="
        --viz-cluster-gradient: ${gradient};
        --viz-cluster-size: ${size}px;
      "
      role="img"
      aria-label="${total} charging points"
    >
      <span class="viz-cluster-count">${total}</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: "viz-cluster-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

// ======================================================
// MAP RESIZE HANDLER
// ======================================================

const MapResizeHandler = () => {
  const map = useMap();

  useEffect(() => {
    const resize = () => map.invalidateSize();

    const frame = requestAnimationFrame(resize);

    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [map]);

  return null;
};

// ======================================================
// CURRENT LOCATION CONTROL
// ======================================================

const LocateControl = () => {
  const map = useMap();

  const locateUser = useCallback(() => {
    if (!navigator.geolocation) {
      console.warn("[VIZ Map] Geolocation is not supported.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        map.flyTo([latitude, longitude], 16, {
          animate: true,
          duration: 1.2,
        });
      },
      (error) => {
        console.warn(
          "[VIZ Map] Unable to get location:",
          error.message
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  }, [map]);

  return (
    <button
      type="button"
      className="viz-map-locate-button"
      onClick={locateUser}
      aria-label="Find my location"
      title="Find my location"
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        <circle cx="12" cy="12" r="8" />
      </svg>
    </button>
  );
};

// ======================================================
// CLUSTERED DEVICE MARKERS
// ======================================================

const DeviceMarkers = ({
  devices,
  onDeviceClickRef,
}) => {
  const validDevices = useMemo(() => {
    if (!Array.isArray(devices)) return [];

    return devices.filter(
      (device) =>
        typeof device.lat === "number" &&
        Number.isFinite(device.lat) &&
        typeof device.lng === "number" &&
        Number.isFinite(device.lng) &&
        device.lat >= -90 &&
        device.lat <= 90 &&
        device.lng >= -180 &&
        device.lng <= 180
    );
  }, [devices]);

  return (
    <MarkerClusterGroup
      chunkedLoading={true}
      maxClusterRadius={65}
      spiderfyOnMaxZoom={true}
      spiderfyOnEveryZoom={false}
      spiderfyDistanceMultiplier={1.5}
      zoomToBoundsOnClick={true}
      showCoverageOnHover={false}
      animate={true}
      disableClusteringAtZoom={18}
      animateAddingMarkers={false}
      removeOutsideVisibleBounds={true}
      iconCreateFunction={createClusterIcon}
      spiderLegPolylineOptions={{
        weight: 1.5,
        color: "#04BFBF",
        opacity: 0.75,
      }}
      polygonOptions={{
        color: "#04BFBF",
        weight: 1,
        opacity: 0.35,
        fillColor: "#04BFBF",
        fillOpacity: 0.06,
      }}
    >
      {validDevices.map((device, index) => {
        const id = String(
          device.device_id ||
          device._id ||
          device.serial_no ||
          index
        );

        const icon = createDeviceIcon(device);

        return (
          <Marker
            key={`${id}-${getNormalizedStatus(device.status)}`}
            position={[device.lat, device.lng]}
            icon={icon}
            title={device.device_id || device.serial_no || "VIZ Charger"}
            eventHandlers={{
              click: (event) => {
                const markerElement =
                  event.target.getElement();

                const innerElement =
                  markerElement?.querySelector(
                    ".viz-device-marker-inner"
                  );

                // Preserve Home.js popup callback.
                // Second argument is the marker inner element.
                if (onDeviceClickRef.current) {
                  onDeviceClickRef.current(
                    device,
                    innerElement || markerElement
                  );
                }
              },
            }}
          />
        );
      })}
    </MarkerClusterGroup>
  );
};

// ======================================================
// MAIN VIZ MAP COMPONENT
// ======================================================

const VizMap = ({
  devices = [],
  onDeviceClick,
}) => {
  const [theme, setTheme] = useState(getInitialTheme);

  const onDeviceClickRef = useRef(onDeviceClick);

  onDeviceClickRef.current = onDeviceClick;

  // ----------------------------------------------------
  // SYSTEM THEME LISTENER
  // ----------------------------------------------------

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return undefined;
    }

    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const handleSystemThemeChange = (event) => {
      let savedTheme = null;

      try {
        savedTheme = localStorage.getItem(
          THEME_STORAGE_KEY
        );
      } catch (error) {
        // Ignore storage errors.
      }

      if (
        savedTheme !== "dark" &&
        savedTheme !== "light"
      ) {
        setTheme(event.matches ? "dark" : "light");
      }
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener(
        "change",
        handleSystemThemeChange
      );
    } else {
      mediaQuery.addListener(handleSystemThemeChange);
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener(
          "change",
          handleSystemThemeChange
        );
      } else {
        mediaQuery.removeListener(handleSystemThemeChange);
      }
    };
  }, []);

  // ----------------------------------------------------
  // THEME TOGGLE
  // ----------------------------------------------------

  const toggleTheme = useCallback(() => {
    const nextTheme =
      theme === "dark" ? "light" : "dark";

    setTheme(nextTheme);

    try {
      localStorage.setItem(
        THEME_STORAGE_KEY,
        nextTheme
      );
    } catch (error) {
      console.warn(
        "[VIZ Map] Unable to save theme:",
        error
      );
    }
  }, [theme]);



  // ----------------------------------------------------
  // RENDER
  // ----------------------------------------------------

  return (
    <div className={`viz-map-wrapper viz-map-${theme}`}>

        <MapContainer
          center={[18.5204, 73.8567]}
          zoom={12}
          minZoom={3}
          maxZoom={18}
          zoomControl={false}
          attributionControl={true}
          scrollWheelZoom={true}
          className="viz-map-canvas"
        >

        {/* Clean base map */}
        <TileLayer
          key={`base-${theme}`}
          url={getTileUrl(MAP_BASE_STYLES, theme)}
          attribution={MAP_ATTRIBUTION}
          subdomains="abcd"
          maxZoom={18}
          maxNativeZoom={18}
          detectRetina={true}
        />

        {/* City, locality and road labels */}
        <TileLayer
          key={`labels-${theme}`}
          url={getTileUrl(MAP_LABEL_STYLES, theme)}
          subdomains="abcd"
          maxZoom={18}
          maxNativeZoom={18}
          detectRetina={true}
          opacity={1}
        />

        <ZoomControl position="topleft" />

        <MapResizeHandler />

        <LocateControl />

        {/* Clustered chargers */}
        <DeviceMarkers
          devices={devices}
          onDeviceClickRef={onDeviceClickRef}
        />

      </MapContainer>

      {/* Theme selector */}
      <button
        type="button"
        className="viz-map-theme-toggle"
        onClick={toggleTheme}
        aria-label={`Switch to ${
          theme === "dark" ? "light" : "dark"
        } map`}
        title={`Switch to ${
          theme === "dark" ? "light" : "dark"
        } map`}
      >
        {theme === "dark" ? (
          <>
            <span className="viz-theme-icon">☀</span>
            <span>Light map</span>
          </>
        ) : (
          <>
            <span className="viz-theme-icon">☾</span>
            <span>Dark map</span>
          </>
        )}
      </button>


    </div>
  );
};

export default VizMap;
