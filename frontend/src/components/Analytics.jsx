import React from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "";

export default function Analytics({ phone, onBack }) {
    const [analytics, setAnalytics] = React.useState(null);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        fetch(`${API_BASE}/vet-analytics?phone=${encodeURIComponent(phone)}`)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setAnalytics(data);
                }
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, [phone]);

    if (loading) {
        return <div className="analytics-box">Loading...</div>;
    }

    return (
        <div className="analytics-box">
            <h2>📊 Analytics Dashboard</h2>
            {analytics && (
                <div className="analytics-stats">
                    <div className="stat-card">
                        <div className="stat-icon">👥</div>
                        <div className="stat-info">
                            <div className="stat-value">{analytics.totalConsultations}</div>
                            <div className="stat-label">Total Consultations</div>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon">💰</div>
                        <div className="stat-info">
                            <div className="stat-value">₹{analytics.totalEarnings}</div>
                            <div className="stat-label">Total Earnings</div>
                        </div>
                    </div>
                </div>
            )}
            <button onClick={onBack} style={{ marginTop: '20px' }}>←</button>
        </div>
    );
}
