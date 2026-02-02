import React from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "";

export default function FavoriteVets({ phone, onBack, onRequestVet }) {
    const [favorites, setFavorites] = React.useState([]);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        loadFavorites();
    }, [phone]);

    async function loadFavorites() {
        try {
            const res = await fetch(`${API_BASE}/favorite-vets?phone=${encodeURIComponent(phone)}`);
            const data = await res.json();
            if (data.success) {
                setFavorites(data.favorites);
            }
            setLoading(false);
        } catch (err) {
            console.error("Failed to load favorites:", err);
            setLoading(false);
        }
    }

    async function removeFavorite(vetPhone) {
        if (!confirm("Remove from favorites?")) return;

        try {
            await fetch(`${API_BASE}/remove-favorite`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ farmerPhone: phone, vetPhone })
            });
            loadFavorites();
        } catch (err) {
            alert("Failed to remove favorite");
        }
    }

    if (loading) {
        return <div className="favorites-box">Loading...</div>;
    }

    return (
        <div className="favorites-box">
            <h2>⭐ My Favorite Vets</h2>
            {favorites.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#666' }}>
                    No favorite vets yet. Add vets to favorites from the request list!
                </p>
            ) : (
                <div className="favorites-list">
                    {favorites.map((vet) => (
                        <div key={vet.phone} className="favorite-card">
                            <div className="favorite-info">
                                <h3>{vet.name}</h3>
                                <p>📞 {vet.phone}</p>
                                <p>👥 {vet.totalConsultations || 0} consultations</p>
                            </div>
                            <div className="favorite-actions">
                                <button
                                    onClick={() => onRequestVet(vet)}
                                    className="btn-primary"
                                >
                                    Request Consultation
                                </button>
                                <button
                                    onClick={() => removeFavorite(vet.phone)}
                                    className="btn-danger"
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <button onClick={onBack} style={{ marginTop: '20px' }}>←</button>
        </div>
    );
}
