import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Save,
  Send,
  Clock,
  User,
  Calendar,
  Activity,
  Volume2,
  Ear,
  Music,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

export default function PedAMPAssessment() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    patientId: "EM",
    patientName: "Emma Martinez",
    assessmentDate: new Date().toISOString().split("T")[0],
    assessor: "Dr. Johnson",

    // PedAMP Domains
    detectionOfSoftSounds: "",
    discriminationOfSounds: "",
    rhythmPattern: "",
    melodyContour: "",
    instrumentRecognition: "",
    pitchDirection: "",
    musicalPattern: "",
    speechInNoise: "",

    // Free text fields
    detectionNotes: "",
    discriminationNotes: "",
    rhythmNotes: "",
    melodyNotes: "",
    instrumentNotes: "",
    pitchNotes: "",
    patternNotes: "",
    speechNotes: "",

    // General fields
    generalObservations: "",
    recommendations: "",
    followUpRequired: "",
  });

  const [completedSections, setCompletedSections] = useState(0);
  const [isDraft, setIsDraft] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const assessmentDomains = [
    {
      id: "detectionOfSoftSounds",
      title: "Detection of Soft Sounds",
      description: "Ability to detect quiet auditory stimuli",
      icon: Volume2,
      options: [
        "Excellent (90-100%)",
        "Good (80-89%)",
        "Fair (70-79%)",
        "Poor (60-69%)",
        "Very Poor (<60%)",
        "Not Assessed",
      ],
      notesField: "detectionNotes",
    },
    {
      id: "discriminationOfSounds",
      title: "Discrimination of Sounds",
      description: "Ability to distinguish between different sounds",
      icon: Ear,
      options: [
        "Excellent (90-100%)",
        "Good (80-89%)",
        "Fair (70-79%)",
        "Poor (60-69%)",
        "Very Poor (<60%)",
        "Not Assessed",
      ],
      notesField: "discriminationNotes",
    },
    {
      id: "rhythmPattern",
      title: "Rhythm Pattern Recognition",
      description: "Recognition of rhythmic patterns in music",
      icon: Music,
      options: [
        "Excellent (90-100%)",
        "Good (80-89%)",
        "Fair (70-79%)",
        "Poor (60-69%)",
        "Very Poor (<60%)",
        "Not Assessed",
      ],
      notesField: "rhythmNotes",
    },
    {
      id: "melodyContour",
      title: "Melody Contour Identification",
      description: "Identification of melodic direction changes",
      icon: Music,
      options: [
        "Excellent (90-100%)",
        "Good (80-89%)",
        "Fair (70-79%)",
        "Poor (60-69%)",
        "Very Poor (<60%)",
        "Not Assessed",
      ],
      notesField: "melodyNotes",
    },
    {
      id: "instrumentRecognition",
      title: "Musical Instrument Recognition",
      description: "Identification of different musical instruments",
      icon: Music,
      options: [
        "Excellent (90-100%)",
        "Good (80-89%)",
        "Fair (70-79%)",
        "Poor (60-69%)",
        "Very Poor (<60%)",
        "Not Assessed",
      ],
      notesField: "instrumentNotes",
    },
    {
      id: "pitchDirection",
      title: "Pitch Direction Changes",
      description: "Detection of pitch changes (up/down)",
      icon: Music,
      options: [
        "Excellent (90-100%)",
        "Good (80-89%)",
        "Fair (70-79%)",
        "Poor (60-69%)",
        "Very Poor (<60%)",
        "Not Assessed",
      ],
      notesField: "pitchNotes",
    },
    {
      id: "musicalPattern",
      title: "Musical Pattern Recognition",
      description: "Recognition of complex musical patterns",
      icon: Music,
      options: [
        "Excellent (90-100%)",
        "Good (80-89%)",
        "Fair (70-79%)",
        "Poor (60-69%)",
        "Very Poor (<60%)",
        "Not Assessed",
      ],
      notesField: "patternNotes",
    },
    {
      id: "speechInNoise",
      title: "Speech Perception in Noise",
      description: "Understanding speech in background noise",
      icon: Volume2,
      options: [
        "Excellent (90-100%)",
        "Good (80-89%)",
        "Fair (70-79%)",
        "Poor (60-69%)",
        "Very Poor (<60%)",
        "Not Assessed",
      ],
      notesField: "speechNotes",
    },
  ];

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Calculate progress
    const totalDomains = assessmentDomains.length;
    const completed = assessmentDomains.filter(
      (domain) =>
        formData[domain.id as keyof typeof formData] &&
        formData[domain.id as keyof typeof formData] !== "",
    ).length;

    if (formData[field as keyof typeof formData] !== value && value !== "") {
      setCompletedSections(Math.min(completed + 1, totalDomains));
    }
  };

  const progressPercentage =
    (completedSections / assessmentDomains.length) * 100;

  const handleSaveDraft = async () => {
    setIsSaving(true);
    setIsDraft(true);

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log("Saving draft:", formData);
    setIsSaving(false);
  };

  const handleSubmit = async () => {
    setIsSaving(true);
    setIsDraft(false);

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));

    console.log("Submitting assessment:", formData);
    setIsSaving(false);

    // Navigate back to patient profile or dashboard
    navigate("/clinician");
  };

  const getPerformanceColor = (performance: string) => {
    if (performance.includes("Excellent")) return "text-green-600";
    if (performance.includes("Good")) return "text-blue-600";
    if (performance.includes("Fair")) return "text-yellow-600";
    if (performance.includes("Poor")) return "text-red-600";
    return "text-gray-600";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/clinician">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  PedAMP Assessment Form
                </h1>
                <p className="text-gray-600 text-sm">
                  Pediatric Auditory Music Perception Protocol
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {isDraft && (
                <Badge
                  variant="outline"
                  className="text-yellow-600 border-yellow-300"
                >
                  <Clock className="h-3 w-3 mr-1" />
                  Draft
                </Badge>
              )}
              <Badge variant="secondary">
                Progress: {Math.round(progressPercentage)}%
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Patient Information Header */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-medical-500" />
                <div>
                  <p className="text-sm text-gray-600">Patient</p>
                  <p className="font-semibold">{formData.patientName}</p>
                  <p className="text-xs text-gray-500">
                    ID: {formData.patientId}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-medical-500" />
                <div>
                  <p className="text-sm text-gray-600">Assessment Date</p>
                  <Input
                    type="date"
                    value={formData.assessmentDate}
                    onChange={(e) =>
                      updateFormData("assessmentDate", e.target.value)
                    }
                    className="h-8 mt-1"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Activity className="h-5 w-5 text-medical-500" />
                <div>
                  <p className="text-sm text-gray-600">Assessor</p>
                  <Input
                    value={formData.assessor}
                    onChange={(e) => updateFormData("assessor", e.target.value)}
                    className="h-8 mt-1"
                    placeholder="Enter assessor name"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-medical-500" />
                <div>
                  <p className="text-sm text-gray-600">Progress</p>
                  <Progress value={progressPercentage} className="mt-2" />
                  <p className="text-xs text-gray-500 mt-1">
                    {completedSections} of {assessmentDomains.length} domains
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Assessment Domains */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {assessmentDomains.map((domain) => {
            const Icon = domain.icon;
            const currentValue = formData[
              domain.id as keyof typeof formData
            ] as string;
            const notesValue = formData[
              domain.notesField as keyof typeof formData
            ] as string;

            return (
              <Card key={domain.id} className="relative">
                <CardHeader className="pb-4">
                  <div className="flex items-start gap-3">
                    <div className="bg-medical-100 p-2 rounded-lg">
                      <Icon className="h-5 w-5 text-medical-600" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg">{domain.title}</CardTitle>
                      <CardDescription className="text-sm">
                        {domain.description}
                      </CardDescription>
                    </div>
                    {currentValue && currentValue !== "Not Assessed" && (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor={domain.id} className="text-sm font-medium">
                      Performance Level
                    </Label>
                    <Select
                      value={currentValue}
                      onValueChange={(value) =>
                        updateFormData(domain.id, value)
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select performance level" />
                      </SelectTrigger>
                      <SelectContent>
                        {domain.options.map((option) => (
                          <SelectItem key={option} value={option}>
                            <span className={getPerformanceColor(option)}>
                              {option}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label
                      htmlFor={domain.notesField}
                      className="text-sm font-medium"
                    >
                      Clinical Notes (Optional)
                    </Label>
                    <Textarea
                      id={domain.notesField}
                      value={notesValue}
                      onChange={(e) =>
                        updateFormData(domain.notesField, e.target.value)
                      }
                      placeholder="Enter detailed observations, child's response, testing conditions, etc."
                      className="mt-1 min-h-[80px]"
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* General Assessment Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-medical-500" />
              General Assessment Summary
            </CardTitle>
            <CardDescription>
              Overall observations and recommendations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label
                htmlFor="generalObservations"
                className="text-sm font-medium"
              >
                General Observations
              </Label>
              <Textarea
                id="generalObservations"
                value={formData.generalObservations}
                onChange={(e) =>
                  updateFormData("generalObservations", e.target.value)
                }
                placeholder="Describe the child's overall cooperation, attention span, behavioral observations, testing environment, etc."
                className="mt-1 min-h-[100px]"
              />
            </div>

            <div>
              <Label htmlFor="recommendations" className="text-sm font-medium">
                Clinical Recommendations
              </Label>
              <Textarea
                id="recommendations"
                value={formData.recommendations}
                onChange={(e) =>
                  updateFormData("recommendations", e.target.value)
                }
                placeholder="Treatment recommendations, therapy suggestions, device adjustments, etc."
                className="mt-1 min-h-[100px]"
              />
            </div>

            <div>
              <Label htmlFor="followUpRequired" className="text-sm font-medium">
                Follow-up Requirements
              </Label>
              <Select
                value={formData.followUpRequired}
                onValueChange={(value) =>
                  updateFormData("followUpRequired", value)
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select follow-up timeline" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1week">1 Week</SelectItem>
                  <SelectItem value="2weeks">2 Weeks</SelectItem>
                  <SelectItem value="1month">1 Month</SelectItem>
                  <SelectItem value="3months">3 Months</SelectItem>
                  <SelectItem value="6months">6 Months</SelectItem>
                  <SelectItem value="none">No Follow-up Required</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-600">
            {isDraft
              ? "Changes are automatically saved as draft"
              : "Assessment submitted successfully"}
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleSaveDraft}
              disabled={isSaving}
              className="flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {isSaving && isDraft ? "Saving..." : "Save Draft"}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSaving || progressPercentage < 80}
              className="flex items-center gap-2 bg-medical-500 hover:bg-medical-600"
            >
              <Send className="h-4 w-4" />
              {isSaving && !isDraft ? "Submitting..." : "Submit Assessment"}
            </Button>
          </div>
        </div>

        {progressPercentage < 80 && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center gap-2 text-yellow-800">
              <AlertCircle className="h-4 w-4" />
              <p className="text-sm">
                Please complete at least 80% of the assessment domains before
                submitting. Currently at {Math.round(progressPercentage)}%.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
