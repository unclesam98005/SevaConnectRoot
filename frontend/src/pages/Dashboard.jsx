import React, { useState, useEffect } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { useAuth } from "../context/AuthContext";
import {
  Users,
  Calendar,
  Clock,
  Ban,
  CheckCircle,
  Baby,
  ArrowRight,
  TrendingUp
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const MetricCard = ({ title, value, icon: Icon, color, onClick }) => (
  <Card 
    className={`metric-card card-hover-lift cursor-pointer bg-white border-l-4`}
    style={{ borderLeftColor: color }}
    onClick={onClick}
    data-testid={`metric-${title.toLowerCase().replace(/\s+/g, '-')}`}
  >
    <CardContent className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <p className="text-3xl font-heading font-bold text-foreground">{value}</p>
        </div>
        <div 
          className="w-12 h-12 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}15` }}
        >
          <Icon className="w-6 h-6" style={{ color }} />
        </div>
      </div>
    </CardContent>
  </Card>
);

const RecentVisitRow = ({ visit, onClick }) => (
  <div 
    className="flex items-center justify-between p-4 hover:bg-seva-orange-light/50 rounded-lg transition-colors cursor-pointer"
    onClick={onClick}
    data-testid={`recent-visit-${visit.visit_id}`}
  >
    <div className="flex items-center gap-4">
      <div className="w-10 h-10 rounded-full bg-seva-blue/10 flex items-center justify-center">
        <Calendar className="w-5 h-5 text-seva-blue" />
      </div>
      <div>
        <p className="font-medium text-foreground">{visit.visit_id}</p>
        <p className="text-sm text-muted-foreground">{visit.city} • {visit.visit_type}</p>
      </div>
    </div>
    <div className="text-right">
      <Badge 
        variant={visit.outcome_status === "Completed" ? "default" : "secondary"}
        className={visit.outcome_status === "Completed" ? "bg-seva-success" : ""}
      >
        {visit.outcome_status || "Pending"}
      </Badge>
      <p className="text-xs text-muted-foreground mt-1">{visit.visit_date}</p>
    </div>
  </div>
);

const Dashboard = () => {
  const [metrics, setMetrics] = useState({
    total_contacts: 0,
    total_visits: 0,
    follow_ups_pending: 0,
    dnc_households: 0,
    consent_given_households: 0,
    with_kids: 0
  });
  const [recentVisits, setRecentVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [metricsRes, visitsRes] = await Promise.all([
        axios.get(`${API}/dashboard/metrics`),
        axios.get(`${API}/dashboard/recent-visits?limit=5`)
      ]);
      setMetrics(metricsRes.data);
      setRecentVisits(visitsRes.data);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-seva-orange"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Welcome, {user?.name?.split(" ")[0]}!
          </h1>
          <p className="text-muted-foreground mt-1">
            Here's your community outreach overview
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <TrendingUp className="w-4 h-4 text-seva-success" />
          <span>Updated just now</span>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <MetricCard
          title="Total Contacts"
          value={metrics.total_contacts}
          icon={Users}
          color="#0066CC"
          onClick={() => navigate("/contacts")}
        />
        <MetricCard
          title="Total Visits"
          value={metrics.total_visits}
          icon={Calendar}
          color="#FF9933"
          onClick={() => navigate("/visits")}
        />
        <MetricCard
          title="Follow-ups Pending"
          value={metrics.follow_ups_pending}
          icon={Clock}
          color="#F59E0B"
          onClick={() => navigate("/visits")}
        />
        <MetricCard
          title="DNC Households"
          value={metrics.dnc_households}
          icon={Ban}
          color="#EF4444"
          onClick={() => navigate("/contacts")}
        />
        <MetricCard
          title="Consent Given"
          value={metrics.consent_given_households}
          icon={CheckCircle}
          color="#10B981"
          onClick={() => navigate("/contacts")}
        />
        <MetricCard
          title="With Kids"
          value={metrics.with_kids}
          icon={Baby}
          color="#8B5CF6"
          onClick={() => navigate("/contacts")}
        />
      </div>

      {/* Recent Visits */}
      <Card className="bg-white border shadow-card" data-testid="recent-visits-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-xl font-heading">Recent Visits</CardTitle>
          <button 
            onClick={() => navigate("/visits")}
            className="text-sm text-seva-blue hover:text-seva-blue-hover flex items-center gap-1 font-medium"
            data-testid="view-all-visits-btn"
          >
            View All
            <ArrowRight className="w-4 h-4" />
          </button>
        </CardHeader>
        <CardContent>
          {recentVisits.length > 0 ? (
            <div className="space-y-2">
              {recentVisits.map((visit) => (
                <RecentVisitRow 
                  key={visit.id} 
                  visit={visit}
                  onClick={() => navigate("/visits")}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No visits recorded yet</p>
              <button 
                onClick={() => navigate("/visits")}
                className="mt-2 text-seva-blue hover:underline text-sm"
              >
                Add your first visit
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card 
          className="bg-seva-orange-light border-none cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigate("/contacts")}
          data-testid="quick-action-contacts"
        >
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-seva-orange flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-heading font-semibold text-foreground">Add New Contact</h3>
              <p className="text-sm text-muted-foreground">Register a new household</p>
            </div>
            <ArrowRight className="w-5 h-5 ml-auto text-seva-orange" />
          </CardContent>
        </Card>

        <Card 
          className="bg-seva-blue-light border-none cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigate("/visits")}
          data-testid="quick-action-visits"
        >
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-seva-blue flex items-center justify-center">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-heading font-semibold text-foreground">Log a Visit</h3>
              <p className="text-sm text-muted-foreground">Record your outreach activity</p>
            </div>
            <ArrowRight className="w-5 h-5 ml-auto text-seva-blue" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
