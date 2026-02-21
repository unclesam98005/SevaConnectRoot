import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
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
  Users,
  Phone,
  Mail,
  MapPin
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const emptyContact = {
  household_name: "",
  first_name: "",
  last_name: "",
  cultural_background: "",
  primary_language: "",
  address_line_1: "",
  address_line_2: "",
  city: "",
  zip_code: "",
  phone_1: "",
  phone_1_type: "",
  email: "",
  preferred_contact_channel: "",
  kids_in_household: "No",
  seniors_in_household: "No",
  interests_topics: "",
  consent_to_contact: "No",
  do_not_contact: "No",
  notes: "",
};

const Contacts = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ city: "", cultural_background: "", consent: "" });
  const [showFilters, setShowFilters] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState(emptyContact);
  const [saving, setSaving] = useState(false);
  const [guideOptions, setGuideOptions] = useState({});

  const fetchContacts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (filters.city) params.append("city", filters.city);
      if (filters.cultural_background) params.append("cultural_background", filters.cultural_background);
      if (filters.consent) params.append("consent", filters.consent);
      
      const response = await axios.get(`${API}/contacts?${params}`);
      setContacts(response.data);
    } catch (error) {
      toast.error("Failed to fetch contacts");
    } finally {
      setLoading(false);
    }
  }, [search, filters]);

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
    fetchContacts();
    fetchGuideOptions();
  }, [fetchContacts]);

  const handleOpenDialog = (contact = null) => {
    if (contact) {
      setEditingContact(contact);
      setFormData({
        household_name: contact.household_name || "",
        first_name: contact.first_name || "",
        last_name: contact.last_name || "",
        cultural_background: contact.cultural_background || "",
        primary_language: contact.primary_language || "",
        address_line_1: contact.address_line_1 || "",
        address_line_2: contact.address_line_2 || "",
        city: contact.city || "",
        zip_code: contact.zip_code || "",
        phone_1: contact.phone_1 || "",
        phone_1_type: contact.phone_1_type || "",
        email: contact.email || "",
        preferred_contact_channel: contact.preferred_contact_channel || "",
        kids_in_household: contact.kids_in_household || "No",
        seniors_in_household: contact.seniors_in_household || "No",
        interests_topics: contact.interests_topics || "",
        consent_to_contact: contact.consent_to_contact || "No",
        do_not_contact: contact.do_not_contact || "No",
        notes: contact.notes || "",
      });
    } else {
      setEditingContact(null);
      setFormData(emptyContact);
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.household_name.trim()) {
      toast.error("Household name is required");
      return;
    }

    setSaving(true);
    try {
      if (editingContact) {
        await axios.put(`${API}/contacts/${editingContact.id}`, formData);
        toast.success("Contact updated successfully");
      } else {
        await axios.post(`${API}/contacts`, formData);
        toast.success("Contact created successfully");
      }
      setDialogOpen(false);
      fetchContacts();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to save contact");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (contact) => {
    if (!window.confirm(`Delete ${contact.household_name}?`)) return;
    
    try {
      await axios.delete(`${API}/contacts/${contact.id}`);
      toast.success("Contact deleted");
      fetchContacts();
    } catch (error) {
      toast.error("Failed to delete contact");
    }
  };

  const clearFilters = () => {
    setFilters({ city: "", cultural_background: "", consent: "" });
    setSearch("");
  };

  return (
    <div className="space-y-6" data-testid="contacts-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Contacts</h1>
          <p className="text-muted-foreground">Manage household contacts</p>
        </div>
        <Button
          onClick={() => handleOpenDialog()}
          className="bg-seva-orange hover:bg-seva-orange-hover text-white btn-active-scale"
          data-testid="add-contact-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Contact
        </Button>
      </div>

      {/* Search & Filters */}
      <Card className="bg-white border shadow-card">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, phone, email, or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="contacts-search-input"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className={showFilters ? "bg-seva-orange-light" : ""}
              data-testid="toggle-filters-btn"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </Button>
          </div>

          {showFilters && (
            <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-4 gap-4">
              <Select
                value={filters.city}
                onValueChange={(value) => setFilters({ ...filters, city: value })}
              >
                <SelectTrigger data-testid="filter-city">
                  <SelectValue placeholder="City" />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.city?.map((city) => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.cultural_background}
                onValueChange={(value) => setFilters({ ...filters, cultural_background: value })}
              >
                <SelectTrigger data-testid="filter-cultural">
                  <SelectValue placeholder="Cultural Background" />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.cultural_background?.map((bg) => (
                    <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.consent}
                onValueChange={(value) => setFilters({ ...filters, consent: value })}
              >
                <SelectTrigger data-testid="filter-consent">
                  <SelectValue placeholder="Consent Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Consent Given</SelectItem>
                  <SelectItem value="No">No Consent</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="ghost" onClick={clearFilters} data-testid="clear-filters-btn">
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contacts Table */}
      <Card className="bg-white border shadow-card">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-seva-orange"></div>
            </div>
          ) : contacts.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold">ID</TableHead>
                    <TableHead className="font-semibold">Household</TableHead>
                    <TableHead className="font-semibold">Contact</TableHead>
                    <TableHead className="font-semibold">City</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="font-semibold">Visits</TableHead>
                    <TableHead className="text-right font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contacts.map((contact) => (
                    <TableRow key={contact.id} className="table-row-hover" data-testid={`contact-row-${contact.contact_id}`}>
                      <TableCell className="font-medium text-seva-blue">{contact.contact_id}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{contact.household_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {contact.first_name} {contact.last_name}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {contact.phone_1 && (
                            <div className="flex items-center gap-1 text-sm">
                              <Phone className="w-3 h-3" />
                              {contact.phone_1}
                            </div>
                          )}
                          {contact.email && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Mail className="w-3 h-3" />
                              {contact.email}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-muted-foreground" />
                          {contact.city || "-"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          {contact.do_not_contact === "Yes" && (
                            <Badge variant="destructive" className="text-xs w-fit">DNC</Badge>
                          )}
                          {contact.consent_to_contact === "Yes" && (
                            <Badge className="bg-seva-success text-xs w-fit">Consent</Badge>
                          )}
                          {contact.kids_in_household === "Yes" && (
                            <Badge variant="secondary" className="text-xs w-fit">Kids</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{contact.visit_count || 0}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenDialog(contact)}
                            data-testid={`edit-contact-${contact.contact_id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(contact)}
                            className="text-destructive hover:text-destructive"
                            data-testid={`delete-contact-${contact.contact_id}`}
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
              <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-lg font-medium text-foreground mb-1">No contacts found</h3>
              <p className="text-muted-foreground mb-4">
                {search || Object.values(filters).some(v => v) 
                  ? "Try adjusting your search or filters"
                  : "Add your first contact to get started"}
              </p>
              {!search && !Object.values(filters).some(v => v) && (
                <Button onClick={() => handleOpenDialog()} className="bg-seva-orange hover:bg-seva-orange-hover text-white">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Contact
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
              {editingContact ? "Edit Contact" : "Add New Contact"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
            <div className="md:col-span-2">
              <Label>Household Name *</Label>
              <Input
                value={formData.household_name}
                onChange={(e) => setFormData({ ...formData, household_name: e.target.value })}
                placeholder="e.g., Patel Family"
                data-testid="contact-household-name"
              />
            </div>

            <div>
              <Label>First Name</Label>
              <Input
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                data-testid="contact-first-name"
              />
            </div>

            <div>
              <Label>Last Name</Label>
              <Input
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                data-testid="contact-last-name"
              />
            </div>

            <div>
              <Label>Cultural Background</Label>
              <Select
                value={formData.cultural_background}
                onValueChange={(value) => setFormData({ ...formData, cultural_background: value })}
              >
                <SelectTrigger data-testid="contact-cultural">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.cultural_background?.map((bg) => (
                    <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Primary Language</Label>
              <Select
                value={formData.primary_language}
                onValueChange={(value) => setFormData({ ...formData, primary_language: value })}
              >
                <SelectTrigger data-testid="contact-language">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.primary_language?.map((lang) => (
                    <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Label>Address Line 1</Label>
              <Input
                value={formData.address_line_1}
                onChange={(e) => setFormData({ ...formData, address_line_1: e.target.value })}
                data-testid="contact-address1"
              />
            </div>

            <div>
              <Label>City</Label>
              <Select
                value={formData.city}
                onValueChange={(value) => setFormData({ ...formData, city: value })}
              >
                <SelectTrigger data-testid="contact-city">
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
              <Label>ZIP Code</Label>
              <Input
                value={formData.zip_code}
                onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
                data-testid="contact-zip"
              />
            </div>

            <div>
              <Label>Phone</Label>
              <Input
                value={formData.phone_1}
                onChange={(e) => setFormData({ ...formData, phone_1: e.target.value })}
                data-testid="contact-phone"
              />
            </div>

            <div>
              <Label>Phone Type</Label>
              <Select
                value={formData.phone_1_type}
                onValueChange={(value) => setFormData({ ...formData, phone_1_type: value })}
              >
                <SelectTrigger data-testid="contact-phone-type">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.phone_type?.map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                data-testid="contact-email"
              />
            </div>

            <div>
              <Label>Preferred Contact Channel</Label>
              <Select
                value={formData.preferred_contact_channel}
                onValueChange={(value) => setFormData({ ...formData, preferred_contact_channel: value })}
              >
                <SelectTrigger data-testid="contact-channel">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {guideOptions.contact_channel?.map((ch) => (
                    <SelectItem key={ch} value={ch}>{ch}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Kids in Household</Label>
              <Select
                value={formData.kids_in_household}
                onValueChange={(value) => setFormData({ ...formData, kids_in_household: value })}
              >
                <SelectTrigger data-testid="contact-kids">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Seniors in Household</Label>
              <Select
                value={formData.seniors_in_household}
                onValueChange={(value) => setFormData({ ...formData, seniors_in_household: value })}
              >
                <SelectTrigger data-testid="contact-seniors">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Consent to Contact</Label>
              <Select
                value={formData.consent_to_contact}
                onValueChange={(value) => setFormData({ ...formData, consent_to_contact: value })}
              >
                <SelectTrigger data-testid="contact-consent">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Do Not Contact</Label>
              <Select
                value={formData.do_not_contact}
                onValueChange={(value) => setFormData({ ...formData, do_not_contact: value })}
              >
                <SelectTrigger data-testid="contact-dnc">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Label>Interests/Topics</Label>
              <Input
                value={formData.interests_topics}
                onChange={(e) => setFormData({ ...formData, interests_topics: e.target.value })}
                placeholder="e.g., Kids classes, cultural events"
                data-testid="contact-interests"
              />
            </div>

            <div className="md:col-span-2">
              <Label>Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                data-testid="contact-notes"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="cancel-contact-btn">
              Cancel
            </Button>
            <Button 
              onClick={handleSave} 
              disabled={saving}
              className="bg-seva-orange hover:bg-seva-orange-hover text-white"
              data-testid="save-contact-btn"
            >
              {saving ? "Saving..." : editingContact ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Contacts;
