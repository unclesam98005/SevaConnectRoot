import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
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
import {
  Plus,
  Trash2,
  BookOpen,
  Globe,
  Languages,
  MapPin,
  Phone,
  MessageSquare,
  CheckCircle,
  Calendar,
  Flag
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CATEGORIES = [
  { id: "cultural_background", label: "Cultural Background", icon: Globe, color: "#FF9933" },
  { id: "primary_language", label: "Primary Language", icon: Languages, color: "#0066CC" },
  { id: "city", label: "City", icon: MapPin, color: "#10B981" },
  { id: "phone_type", label: "Phone Type", icon: Phone, color: "#8B5CF6" },
  { id: "contact_channel", label: "Contact Channel", icon: MessageSquare, color: "#F59E0B" },
  { id: "visit_type", label: "Visit Type", icon: Calendar, color: "#EF4444" },
  { id: "outcome_status", label: "Outcome Status", icon: Flag, color: "#06B6D4" },
];

const CategoryCard = ({ category, items, onAddItem, onDeleteItem, isAdmin }) => {
  const Icon = category.icon;
  
  return (
    <Card className="bg-white border shadow-card card-hover-lift" data-testid={`guide-category-${category.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${category.color}15` }}
            >
              <Icon className="w-5 h-5" style={{ color: category.color }} />
            </div>
            <div>
              <CardTitle className="text-lg font-heading">{category.label}</CardTitle>
              <CardDescription>{items.length} options</CardDescription>
            </div>
          </div>
          {isAdmin && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onAddItem(category.id)}
              className="text-seva-blue hover:text-seva-blue-hover"
              data-testid={`add-${category.id}-btn`}
            >
              <Plus className="w-4 h-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <Badge 
              key={item.id} 
              variant="secondary"
              className="px-3 py-1 flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition-colors"
              data-testid={`guide-item-${item.id}`}
            >
              {item.value}
              {isAdmin && (
                <button
                  onClick={() => onDeleteItem(item)}
                  className="ml-1 hover:text-destructive transition-colors"
                  data-testid={`delete-guide-${item.id}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </Badge>
          ))}
          {items.length === 0 && (
            <p className="text-sm text-muted-foreground">No options added yet</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const VolunteerGuide = () => {
  const [guideItems, setGuideItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [newValue, setNewValue] = useState("");
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const fetchGuideItems = async () => {
    try {
      const response = await axios.get(`${API}/volunteer-guide`);
      setGuideItems(response.data);
    } catch (error) {
      toast.error("Failed to fetch volunteer guide");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuideItems();
  }, []);

  const handleOpenDialog = (categoryId) => {
    setSelectedCategory(categoryId);
    setNewValue("");
    setDialogOpen(true);
  };

  const handleAddItem = async () => {
    if (!newValue.trim()) {
      toast.error("Value is required");
      return;
    }

    setSaving(true);
    try {
      await axios.post(`${API}/volunteer-guide`, {
        category: selectedCategory,
        value: newValue.trim()
      });
      toast.success("Item added successfully");
      setDialogOpen(false);
      fetchGuideItems();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to add item");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Delete "${item.value}"?`)) return;
    
    try {
      await axios.delete(`${API}/volunteer-guide/${item.id}`);
      toast.success("Item deleted");
      fetchGuideItems();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to delete item");
    }
  };

  const getItemsByCategory = (categoryId) => {
    return guideItems.filter(item => item.category === categoryId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-seva-orange"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="volunteer-guide-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Volunteer Guide</h1>
          <p className="text-muted-foreground">
            Dropdown options for forms and filters
          </p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => {
              setSelectedCategory("");
              setNewValue("");
              setDialogOpen(true);
            }}
            className="bg-seva-orange hover:bg-seva-orange-hover text-white btn-active-scale"
            data-testid="add-guide-item-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Option
          </Button>
        )}
      </div>

      {/* Info Banner */}
      <Card className="bg-seva-blue-light border-none">
        <CardContent className="p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-seva-blue flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="font-heading font-semibold text-foreground">How it works</h3>
            <p className="text-sm text-muted-foreground">
              These options populate dropdown menus throughout the app. {isAdmin ? "As an admin, you can add or remove options." : "Contact an admin to modify these options."}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CATEGORIES.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            items={getItemsByCategory(category.id)}
            onAddItem={handleOpenDialog}
            onDeleteItem={handleDeleteItem}
            isAdmin={isAdmin}
          />
        ))}
      </div>

      {/* Add Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">Add New Option</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Category</Label>
              <Select
                value={selectedCategory}
                onValueChange={setSelectedCategory}
              >
                <SelectTrigger data-testid="guide-category-select">
                  <SelectValue placeholder="Select category..." />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Value</Label>
              <Input
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="Enter the option value..."
                data-testid="guide-value-input"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="cancel-guide-btn">
              Cancel
            </Button>
            <Button 
              onClick={handleAddItem} 
              disabled={saving || !selectedCategory || !newValue.trim()}
              className="bg-seva-orange hover:bg-seva-orange-hover text-white"
              data-testid="save-guide-btn"
            >
              {saving ? "Adding..." : "Add Option"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VolunteerGuide;
