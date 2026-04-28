import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
    PlusSquare, Map as MapIcon, List, Search, Bell,
    MapPin, Clock, Phone, Check, Heart, Navigation, Store,
    Crosshair, Home, Loader2, AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import axios from 'axios';
import PatientSidebar from '../../components/patient/PatientSidebar';

// Fix for default marker icons in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom Icons for map markers
const activePharmacyIcon = new L.DivIcon({
    className: 'bg-transparent',
    html: `<div class="bg-blue-600 text-white rounded-full p-1.5 shadow-lg border-2 border-white"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 20.5A2.5 2.5 0 0 0 13 23h5a2.5 2.5 0 0 0 2.5-2.5v-11a2.5 2.5 0 0 0-2.5-2.5H18"/><path d="M6 3v13"/><path d="M2 9h8"/></svg></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30]
});

const defaultPharmacyIcon = new L.DivIcon({
    className: 'bg-transparent',
    html: `<div class="bg-gray-500 text-white rounded-full p-1.5 shadow-md border-2 border-white"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/></svg></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26]
});

const hospitalIcon = new L.DivIcon({
    className: 'bg-transparent',
    html: `<div class="bg-red-500 text-white rounded-full p-1.5 shadow-md border-2 border-white"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26]
});

const Pharmacy = () => {
    const navigate = useNavigate();
    const mapRef = useRef(null);
    
    // Initial center: Sri Lanka (Colombo)
    const [center, setCenter] = useState([6.9271, 79.8612]);
    const [zoom, setZoom] = useState(13);
    const [pharmacies, setPharmacies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [selectedId, setSelectedId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    // Component to handle programmatic map view changes
    const ChangeView = ({ center, zoom }) => {
        const map = useMapEvents({});
        useEffect(() => {
            map.setView(center, zoom, { animate: true });
        }, [center, zoom]);
        return null;
    };

    // Component to handle map movement events
    const MapEvents = () => {
        useMapEvents({
            moveend: (e) => {
                const map = e.target;
                const newCenter = [map.getCenter().lat, map.getCenter().lng];
                const newZoom = map.getZoom();
                
                // Only update state if movement was significant (to avoid loops with ChangeView)
                setCenter(prev => {
                    const dist = Math.abs(prev[0] - newCenter[0]) + Math.abs(prev[1] - newCenter[1]);
                    return dist > 0.0001 ? newCenter : prev;
                });
                setZoom(prev => Math.abs(prev - newZoom) > 0.1 ? newZoom : prev);
            },
        });
        return null;
    };

    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371; // Radius of the earth in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = 
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const d = R * c; // Distance in km
        return d.toFixed(1);
    };

    const fetchPharmacies = async (lat, lon) => {
        if (!lat || !lon || isNaN(lat) || isNaN(lon)) return;
        
        console.log(`Fetching pharmacies for: ${lat}, ${lon}`);
        setLoading(true);
        setError(null);
        try {
            // Overpass API query for pharmacies (amenity or healthcare) within 5km
            const query = `[out:json];(node(around:5000, ${lat}, ${lon})[amenity=pharmacy];node(around:5000, ${lat}, ${lon})[healthcare=pharmacy];);out;`;
            const response = await axios.get(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
            
            console.log(`API response elements: ${response.data.elements?.length || 0}`);
            
            const fetchedPharmacies = response.data.elements.map(el => ({
                id: el.id,
                name: el.tags.name || 'Unnamed Pharmacy',
                address: el.tags['addr:full'] || el.tags['addr:street'] || 'Address not available',
                distance: `${calculateDistance(lat, lon, el.lat, el.lon)} km`,
                status: 'Open Now', // Hardcoded as OSM doesn't always have opening hours
                statusColor: 'text-green-600',
                statusBg: 'bg-green-50',
                closes: el.tags.opening_hours || 'Check schedule',
                stocked: true,
                coords: [el.lat, el.lon],
                phone: el.tags.phone || el.tags['contact:phone'] || 'N/A'
            }));

            setPharmacies(fetchedPharmacies);
            if (fetchedPharmacies.length > 0) {
                setSelectedId(fetchedPharmacies[0].id);
            }
        } catch (err) {
            console.error('Error fetching pharmacies:', err);
            setError('Failed to fetch pharmacies. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleGetLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    setCenter([latitude, longitude]);
                    fetchPharmacies(latitude, longitude);
                },
                (err) => {
                    console.error('Geolocation error:', err);
                    // Fallback to default fetch if geolocation fails
                    fetchPharmacies(center[0], center[1]);
                }
            );
        } else {
            fetchPharmacies(center[0], center[1]);
        }
    };

    useEffect(() => {
        handleGetLocation();
    }, []);

    const filteredPharmacies = pharmacies.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.address.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const selectedPharmacy = pharmacies.find(p => p.id === selectedId);

    return (
        <div className="h-screen flex font-sans overflow-hidden bg-white">
            <PatientSidebar />

            <div className="flex-1 ml-64 flex flex-col overflow-hidden relative">
                {/* Header */}
                <header className="h-[70px] border-b border-gray-200 flex items-center justify-between px-6 shrink-0 bg-white z-20">
                <div className="flex items-center gap-6">
                    <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-xl font-bold text-[#0f172a] hover:text-blue-600 transition-colors">
                        <div className="bg-blue-600 text-white p-1 rounded-md">
                            <PlusSquare size={18} />
                        </div>
                        PharmFinder
                    </button>

                    <div className="h-6 w-px bg-gray-300 mx-2"></div>

                    <div className="flex items-center bg-gray-100 rounded-lg p-1">
                        <button className="flex items-center gap-2 bg-[#0f172a] text-white px-4 py-1.5 rounded-md text-sm font-semibold shadow-sm">
                            <MapIcon size={16} /> Map View
                        </button>
                        <button className="flex items-center gap-2 text-gray-600 px-4 py-1.5 rounded-md text-sm font-semibold hover:bg-gray-200 transition-colors">
                            <List size={16} /> List
                        </button>
                    </div>
                </div>

                <div className="flex-1 max-w-xl mx-8 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search pharmacy name or location..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-[#f4f6fa] border border-transparent rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                </div>

                <div className="flex items-center gap-5">
                    <button className="p-2 text-gray-400 hover:bg-gray-100 rounded-full transition-colors relative border border-gray-200">
                        <Bell size={18} />
                    </button>

                    <div className="flex items-center gap-3 cursor-pointer">
                        <span className="font-semibold text-gray-900 text-sm">John Doe</span>
                        <div className="w-9 h-9 bg-slate-200 rounded-full overflow-hidden border border-gray-300">
                            <img src="https://api.dicebear.com/7.x/notionists/svg?seed=John&backgroundColor=e2e8f0" alt="John" className="w-full h-full object-cover" />
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content Layout */}
            <div className="flex flex-1 overflow-hidden relative">

                {/* Left Sidebar - List */}
                <aside className="w-[380px] bg-white border-r border-gray-200 flex flex-col h-full shrink-0 z-10 shadow-[4px_0_15px_rgba(0,0,0,0.02)]">
                    <div className="p-5 border-b border-gray-100">
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="text-[20px] font-bold text-[#0f172a]">Nearby Pharmacies</h2>
                            <button className="text-blue-600 text-sm font-semibold hover:underline">Filters</button>
                        </div>
                        <p className="text-gray-500 text-sm flex items-center gap-1.5">
                            <MapPin size={14} /> {pharmacies.length > 0 ? `Showing ${filteredPharmacies.length} pharmacies` : 'Searching for pharmacies...'}
                        </p>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        {loading && (
                            <div className="flex flex-col items-center justify-center h-40 text-gray-500 gap-2">
                                <Loader2 className="animate-spin" size={24} />
                                <p className="text-sm">Finding nearby pharmacies...</p>
                            </div>
                        )}

                        {error && (
                            <div className="p-5 text-center">
                                <div className="bg-red-50 text-red-600 p-4 rounded-lg flex flex-col items-center gap-2">
                                    <AlertCircle size={20} />
                                    <p className="text-sm font-medium">{error}</p>
                                    <button 
                                        onClick={() => fetchPharmacies(center[0], center[1])}
                                        className="mt-2 text-xs bg-red-600 text-white px-3 py-1.5 rounded-md font-bold"
                                    >
                                        Retry
                                    </button>
                                </div>
                            </div>
                        )}

                        {!loading && filteredPharmacies.length === 0 && !error && (
                            <div className="flex flex-col items-center justify-center h-52 text-gray-500 p-10 text-center">
                                <Search size={24} className="mb-2 opacity-20" />
                                <p className="text-sm italic mb-4">No pharmacies found in this area. Try redoing the search or searching a different location in Sri Lanka.</p>
                                <button 
                                    onClick={() => {
                                        const colombo = [6.9271, 79.8612];
                                        setCenter(colombo);
                                        setZoom(13);
                                        fetchPharmacies(colombo[0], colombo[1]);
                                    }}
                                    className="text-xs bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors"
                                >
                                    Search in Colombo
                                </button>
                            </div>
                        )}

                        {filteredPharmacies.map((pharm) => (
                            <div
                                key={pharm.id}
                                onClick={() => {
                                    setSelectedId(pharm.id);
                                    setCenter(pharm.coords);
                                    setZoom(16); // Auto-zoom in when selected
                                }}
                                className={`p-5 relative border-b border-gray-50 cursor-pointer transition-all ${selectedId === pharm.id ? 'border-l-4 border-l-blue-600 bg-blue-50/10 shadow-inner' : 'hover:bg-gray-50 border-l-4 border-l-transparent'}`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${pharm.statusBg} ${pharm.statusColor}`}>
                                        {pharm.status}
                                    </span>
                                    <span className="text-blue-600 text-sm font-bold">{pharm.distance}</span>
                                </div>

                                <h3 className="text-[16px] font-bold text-[#0f172a] mb-1">{pharm.name}</h3>
                                <p className="text-gray-500 text-[13px] mb-3 line-clamp-2">{pharm.address}</p>

                                {selectedId === pharm.id && (
                                    <>
                                        <div className="flex items-center gap-4 text-[12px] font-medium text-gray-600 mb-4">
                                            <span className="flex items-center gap-1"><Clock size={13} /> {pharm.closes}</span>
                                            <span className="flex items-center gap-1"><Check size={13} className="text-green-500" /> Stocked</span>
                                        </div>
                                        <div className="flex gap-2 text-sm font-semibold">
                                            <a 
                                                href={`https://www.google.com/maps/dir/?api=1&destination=${pharm.coords[0]},${pharm.coords[1]}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex-1 bg-[#0f172a] text-white py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                                            >
                                                <Navigation size={15} /> Directions
                                            </a>
                                            <a 
                                                href={`tel:${pharm.phone}`}
                                                className="w-10 bg-white border border-gray-200 text-gray-700 py-2 rounded-lg flex items-center justify-center hover:bg-gray-50 transition-colors"
                                            >
                                                <Phone size={15} />
                                            </a>
                                        </div>
                                    </>
                                )}

                                {selectedId !== pharm.id && (
                                    <div className="flex gap-2">
                                        <button className="flex-1 bg-[#f4f6fa] text-[#0f172a] py-2 rounded-lg font-semibold hover:bg-[#e2e8f0] transition-colors text-sm">
                                            Details
                                        </button>
                                        <button className="w-10 bg-white border border-gray-200 text-gray-500 py-2 rounded-lg flex items-center justify-center hover:bg-gray-50 transition-colors">
                                            <Heart size={15} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </aside>

                {/* Right Side - Map Container */}
                <div className="flex-1 bg-[#e5e5f7] relative">
                    <MapContainer
                        center={center}
                        zoom={zoom}
                        zoomControl={false}
                        className="w-full h-full"
                        style={{ backgroundColor: '#dcfce7' }}
                    >
                        <TileLayer
                            attribution='&copy; OpenStreetMap contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        
                        <ChangeView center={center} zoom={zoom} />
                        <MapEvents />
                        <ZoomControl position="topright" />

                        {filteredPharmacies.map(p => (
                            <Marker
                                key={p.id}
                                position={p.coords}
                                icon={selectedId === p.id ? activePharmacyIcon : defaultPharmacyIcon}
                                eventHandlers={{
                                    click: () => setSelectedId(p.id),
                                }}
                            >
                                <Popup>
                                    <div className="font-bold">{p.name}</div>
                                    <div className="text-xs text-gray-500">{p.address}</div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>

                    {/* Floating UI Elements over Map */}

                    {/* Selected marker info bubble */}
                    {selectedPharmacy && (
                        <div className="absolute top-[30%] left-1/2 z-[400] bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg pointer-events-none transform -translate-x-1/2 -translate-y-[45px]">
                            {selectedPharmacy.name}
                            <div className="absolute w-2 h-2 bg-blue-600 rotate-45 -bottom-1 left-1/2 transform -translate-x-1/2"></div>
                        </div>
                    )}

                    {/* Redo search button */}
                    <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-[400] bg-white rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.1)] p-4 flex items-center gap-6 border border-gray-100">
                        <div className="text-xs">
                            <span className="text-gray-400 font-bold uppercase tracking-wider block mb-1">Search Area</span>
                            <div className="border-b-2 border-dashed border-gray-300 w-32"></div>
                        </div>
                        <button 
                            onClick={() => fetchPharmacies(center[0], center[1])}
                            disabled={loading}
                            className="bg-blue-50 text-blue-600 font-bold py-2 px-6 rounded-lg text-sm hover:bg-blue-100 transition-all flex items-center gap-2 disabled:opacity-50"
                        >
                            {loading ? <Loader2 size={16} className="animate-spin" /> : null}
                            Redo search here
                        </button>
                    </div>

                    {/* Current location button */}
                    <div className="absolute top-[80px] right-3 z-[400]">
                        <button 
                            onClick={handleGetLocation}
                            className="bg-white p-2.5 rounded-md shadow-[0_4px_12px_rgba(0,0,0,0.1)] border border-gray-200 hover:bg-gray-50 transition-all group"
                            title="Find my location"
                        >
                            <Crosshair size={20} className="text-gray-700 group-hover:text-blue-600" />
                        </button>
                    </div>

                </div>
            </div>
        </div>
    </div>
);
};

export default Pharmacy;
