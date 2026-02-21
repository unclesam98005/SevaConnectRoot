import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Filter,
  X,
  Calendar,
  MapPin,
  Users as UsersIcon,
  Clock
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const emptyVisit = {
  contact_id: "",
  visit_date: new Date().toISOString().split("T")[0],
  visit_type: "",
  city: "",
  team_members: "",
  purpose: "",
  summary_notes: "",
  follow_up_action: "",
  follow_up_due_date: "",
  follow_up_owner: "",
  outcome_status: "",
  next_planned_visit: "",
};

const Visits = () => {
  const [visits, setVisits] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ visit_type: "", outcome_status: "", city: "" });
  const [showFilters, setShowFilters] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVisit, setEditingVisit] = useState(null);
  const [formData, setFormData] = useState(emptyVisit);
  const [saving, setSaving] = useState(false);
  const [guideOptions, setGuideOptions] = useState({});

  const fetchVisits = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (filters.visit_type) params.append("visit_type", filters.visit_type);
      if (filters.outcome_status) params.append("outcome_status", filters.outcome_status);
      if (filters.city) params.append("city", filters.city);
      
      const response = await axios.get(`${API}/visits?${params}`);
      setVisits(response.data);
    } catch (error) {
      toast.error("Failed to fetch visits");
    } finally {
      setLoading(false);
    }
  }, [search, filters]);

  const fetchContacts = async () => {
    try {
      const response = await axios.get(`${API}/contacts`);
      setContacts(response.data);
    } catch (error) {
      console.error("Failed to fetch contacts");
    }
  };

  const fetchGuideOptions = async () => {
    try {
      const response = await axios.get(`${API}/volunteer-guide`);
      const grouped = response.data.reduce((acc, item) => {
        if (!acc[item.category]) acc[item.category] = [];
        acc[item.category].push(item.value);
        return acc;
      }, {});
      setGuideOptions(grouped);
    } catch (error) {
      console.error("Failed to fetch guide options");
    }
  };

  useEffect(() => {
    fetchVisits();
    fetchContacts();
    fetchGuideOptions();
  }, [fetchVisits]);

  const handleOpenDialog = (visit = null) => {
    if (visit) {
      setEditingVisit(visit);
      setFormData({
        contact_id: visit.contact_id || "",
        visit_date: visit.visit_date || "",
        visit_type: visit.visit_type || "",
        city: visit.city || "",
        team_members: visit.team_members || "",
        purpose: visit.purpose || "",
        summary_notes: visit.summary_notes || "",
        follow_up_action: visit.follow_up_action || "",
        follow_up_due_date: visit.follow_up_due_date || "",
        follow_up_owner: visit.follow_up_owner || "",
        outcome_status: visit.outcome_status || "",
        next_planned_visit: visit.next_planned_visit || "",
      });
    } else {
      setEditingVisit(null);
      setFormData(emptyVisit);
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.contact_id) {
      toast.error("Contact is required");
      return;
    }
    if (!formData.visit_date) {
      toast.error("Visit date is required");
      return;
    }
    if (!formData.visit_type) {
      toast.error("Visit type is required");
      return;
    }

    setSaving(true);
    try {
      if (editingVisit) {
        await axios.put(`${API}/visits/${editingVisit.id}`, formData);
        toast.success("Visit updated successfully");
      } else {
        await axios.post(`${API}/visits`, formData);
        toast.success("Visit created successfully");
      }
      setDialogOpen(false);
      fetchVisits();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to save visit");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (visit) => {
    if (!window.confirm(`Delete visit ${visit.visit_id}?`)) return;
    
    try {
      await axios.delete(`${API}/visits/${visit.id}`);
      toast.success("Visit deleted");
      fetchVisits();
    } catch (error) {
      toast.error("Failed to delete visit");
    }
  };

  const clearFilters = () => {
    setFilters({ visit_type: "", outcome_status: "", city: "" });
    setSearch("");
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Completed": return "bg-seva-success";
      case "Pending": return "bg-seva-warning";
      case "Visit Again": return "bg-seva-blue";
      case "Not interested": return "bg-gray-400";
      case "DNC requested": return "bg-seva-error";
      default: return "bg-gray-300";
    }
  };

  const getContactName = (contactId) => {
    const contact = contacts.find(c => c.contact_id === contactId || c.id === contactId);
    return contact?.household_name || contactId;
  };

  return (
    <div className="space-y-6" data-testid="visits-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Recent Visits</h1>
          <p className="text-muted-foreground">Track outreach activities</p>
        </div>
        <Button
          onClick={() => handleOpenDialog()}
          className="bg-seva-orange hover:bg-seva-orange-hover text-white btn-active-scale"
          data-testid="add-visit-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          Log Visit
        </Button>
      </div>

      {/* Search & Filters */}
      <Card className="bg-white border shadow-card">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by visit ID, contact, or notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="visits-search-input"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className={showFilters ? "bg-seva-orange-light" : ""}
              data-testid="toggle-visit-filters-btn"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </Button>
          </div>

          {showFilters && (
            <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-4 gap-4">
              <Select
                value={filters.visit_type}
                onValueChange={(value) => setFilters({ ...filters, visit_type: value })}
              >
                <SelectTrigger data-testid="filter-visit-type">
                  <SelectValue placeholder="Visit Type" />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.visit_type?.map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.outcome_status}
                onValueChange={(value) => setFilters({ ...filters, outcome_status: value })}
              >
                <SelectTrigger data-testid="filter-outcome">
                  <SelectValue placeholder="Outcome Status" />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.outcome_status?.map((status) => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.city}
                onValueChange={(value) => setFilters({ ...filters, city: value })}
              >
                <SelectTrigger data-testid="filter-visit-city">
                  <SelectValue placeholder="City" />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.city?.map((city) => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button variant="ghost" onClick={clearFilters} data-testid="clear-visit-filters-btn">
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Visits Table */}
      <Card className="bg-white border shadow-card">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-seva-orange"></div>
            </div>
          ) : visits.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold">Visit ID</TableHead>
                    <TableHead className="font-semibold">Contact</TableHead>
                    <TableHead className="font-semibold">Date</TableHead>
                    <TableHead className="font-semibold">Type</TableHead>
                    <TableHead className="font-semibold">City</TableHead>
                    <TableHead className="font-semibold">Team</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="text-right font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visits.map((visit) => (
                    <TableRow key={visit.id} className="table-row-hover" data-testid={`visit-row-${visit.visit_id}`}>
                      <TableCell className="font-medium text-seva-blue">{visit.visit_id}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{getContactName(visit.contact_id)}</p>
                          <p className="text-xs text-muted-foreground">{visit.contact_id}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-muted-foreground" />
                          {visit.visit_date}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{visit.visit_type}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-muted-foreground" />
                          {visit.city || "-"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <UsersIcon className="w-3 h-3 text-muted-foreground" />
                          {visit.team_members || "-"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={`${getStatusColor(visit.outcome_status)} text-white`}>
                          {visit.outcome_status || "Pending"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenDialog(visit)}
                            data-testid={`edit-visit-${visit.visit_id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(visit)}
                            className="text-destructive hover:text-destructive"
                            data-testid={`delete-visit-${visit.visit_id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-lg font-medium text-foreground mb-1">No visits found</h3>
              <p className="text-muted-foreground mb-4">
                {search || Object.values(filters).some(v => v) 
                  ? "Try adjusting your search or filters"
                  : "Log your first visit to get started"}
              </p>
              {!search && !Object.values(filters).some(v => v) && (
                <Button onClick={() => handleOpenDialog()} className="bg-seva-orange hover:bg-seva-orange-hover text-white">
                  <Plus className="w-4 h-4 mr-2" />
                  Log Visit
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {editingVisit ? "Edit Visit" : "Log New Visit"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
            <div>
              <Label>Contact *</Label>
              <Select
                value={formData.contact_id}
                onValueChange={(value) => setFormData({ ...formData, contact_id: value })}
              >
                <SelectTrigger data-testid="visit-contact">
                  <SelectValue placeholder="Select contact..." />
                </SelectTrigger>
                <SelectContent>
                  {contacts.map((contact) => (
                    <SelectItem key={contact.id} value={contact.contact_id}>
                      {contact.household_name} ({contact.contact_id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Visit Date *</Label>
              <Input
                type="date"
                value={formData.visit_date}
                onChange={(e) => setFormData({ ...formData, visit_date: e.target.value })}
                data-testid="visit-date"
              />
            </div>

            <div>
              <Label>Visit Type *</Label>
              <Select
                value={formData.visit_type}
                onValueChange={(value) => setFormData({ ...formData, visit_type: value })}
              >
                <SelectTrigger data-testid="visit-type">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.visit_type?.map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>City</Label>
              <Select
                value={formData.city}
                onValueChange={(value) => setFormData({ ...formData, city: value })}
              >
                <SelectTrigger data-testid="visit-city">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.city?.map((city) => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Team Members</Label>
              <Input
                value={formData.team_members}
                onChange={(e) => setFormData({ ...formData, team_members: e.target.value })}
                placeholder="e.g., Amit, Neha"
                data-testid="visit-team"
              />
            </div>

            <div>
              <Label>Purpose</Label>
              <Input
                value={formData.purpose}
                onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                placeholder="e.g., Intro visit"
                data-testid="visit-purpose"
              />
            </div>

            <div className="md:col-span-2">
              <Label>Summary Notes</Label>
              <Textarea
                value={formData.summary_notes}
                onChange={(e) => setFormData({ ...formData, summary_notes: e.target.value })}
                rows={3}
                data-testid="visit-notes"
              />
            </div>

            <div>
              <Label>Follow-up Action</Label>
              <Input
                value={formData.follow_up_action}
                onChange={(e) => setFormData({ ...formData, follow_up_action: e.target.value })}
                placeholder="e.g., Send event schedule"
                data-testid="visit-followup-action"
              />
            </div>

            <div>
              <Label>Follow-up Due Date</Label>
              <Input
                type="date"
                value={formData.follow_up_due_date}
                onChange={(e) => setFormData({ ...formData, follow_up_due_date: e.target.value })}
                data-testid="visit-followup-date"
              />
            </div>

            <div>
              <Label>Follow-up Owner</Label>
              <Input
                value={formData.follow_up_owner}
                onChange={(e) => setFormData({ ...formData, follow_up_owner: e.target.value })}
                data-testid="visit-followup-owner"
              />
            </div>

            <div>
              <Label>Outcome Status</Label>
              <Select
                value={formData.outcome_status}
                onValueChange={(value) => setFormData({ ...formData, outcome_status: value })}
              >
                <SelectTrigger data-testid="visit-outcome">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.outcome_status?.map((status) => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Next Planned Visit</Label>
              <Input
                type="date"
                value={formData.next_planned_visit}
                onChange={(e) => setFormData({ ...formData, next_planned_visit: e.target.value })}
                data-testid="visit-next-date"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="cancel-visit-btn">
              Cancel
            </Button>
            <Button 
              onClick={handleSave} 
              disabled={saving}
              className="bg-seva-orange hover:bg-seva-orange-hover text-white"
              data-testid="save-visit-btn"
            >
              {saving ? "Saving..." : editingVisit ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Visits;
