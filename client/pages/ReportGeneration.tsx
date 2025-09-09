import { useState } from "react";
import { Link, useParams } from "react-router-dom";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  FileText,
  Download,
  Eye,
  Calendar,
  User,
  Clock,
  CheckCircle,
  Settings,
  Printer,
  Mail,
  Share,
} from "lucide-react";

export default function ReportGeneration() {
  const { patientId } = useParams();

  // Redirect to patient selection if no patient ID provided
  if (!patientId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50 flex items-center justify-center">
        <Card className="max-w-md mx-auto text-center">
          <CardContent className="p-8">
            <FileText className="h-16 w-16 text-medical-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Select a Patient</h2>
            <p className="text-gray-600 mb-4">
              Please select a patient to generate their clinical report.
            </p>
            <Link to="/report-patient-selection">
              <Button>Select Patient</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Patient database
  const patients = {
    EM: { id: "EM", name: "Emma Martinez" },
    LK: { id: "LK", name: "Liam Kim" },
    MR: { id: "MR", name: "Maya Rodriguez" },
    JS: { id: "JS", name: "James Smith" },
    AW: { id: "AW", name: "Aisha Wilson" },
    CL: { id: "CL", name: "Connor Lee" },
  };

  const currentPatient = patients[patientId as keyof typeof patients] || {
    id: patientId,
    name: "Unknown Patient",
  };

  const [reportConfig, setReportConfig] = useState({
    patientId: currentPatient.id,
    patientName: currentPatient.name,
    reportType: "",
    includeStatements: {
      summary: true,
      assessmentDetails: true,
      recommendations: true,
      progressGraphs: false,
      caregiverFeedback: false,
      nextSteps: true,
    },
    customNotes: "",
    reportDate: new Date().toISOString().split("T")[0],
    clinicianName: "Dr. Sarah Johnson",
    reportTitle: "",
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [previewMode, setPreviewMode] = useState(true);

  // Get real patient data based on patientId
  const getPatientData = () => {
    const patientMapping: Record<string, any> = {
      EM: {
        name: "Emma Martinez",
        age: "4 years 7 months",
        dateOfBirth: "June 15, 2019",
        hearingLoss: "Moderate-Severe Sensorineural",
        hearingAids: "Phonak Sky™ Link Marvel (Bilateral)",
      },
      LK: {
        name: "Liam Kim",
        age: "7 years 3 months",
        dateOfBirth: "August 22, 2017",
        hearingLoss: "Severe Sensorineural",
        hearingAids: "Oticon Xceed Play (Bilateral)",
      },
      MR: {
        name: "Maya Rodriguez",
        age: "3 years 11 months",
        dateOfBirth: "January 10, 2021",
        hearingLoss: "Assessment pending",
        hearingAids: "Under evaluation",
      },
      JS: {
        name: "James Smith",
        age: "6 years 1 month",
        dateOfBirth: "November 3, 2018",
        hearingLoss: "Moderate Sensorineural",
        hearingAids: "New fitting scheduled",
      },
      AW: {
        name: "Aisha Wilson",
        age: "5 years 5 months",
        dateOfBirth: "June 18, 2019",
        hearingLoss: "Middle ear evaluation pending",
        hearingAids: "Under evaluation",
      },
      CL: {
        name: "Connor Lee",
        age: "4 years 10 months",
        dateOfBirth: "February 14, 2020",
        hearingLoss: "Comprehensive evaluation incomplete",
        hearingAids: "Assessment pending",
      },
    };

    const patient = patientMapping[patientId] || {
      name: "Unknown Patient",
      age: "Unknown",
      dateOfBirth: "Unknown",
      hearingLoss: "Assessment needed",
      hearingAids: "TBD",
    };

    // Load assessment data to calculate average score and last assessment
    const assessmentData = JSON.parse(
      localStorage.getItem(`assessments_${patientId}`) || "[]",
    );

    let lastAssessment = "December 10, 2024"; // Default for preview
    let averageScore = "83%"; // Default for preview

    if (assessmentData.length > 0) {
      // Get latest assessment date
      const latestAssessment = assessmentData[assessmentData.length - 1];
      lastAssessment = new Date(
        latestAssessment.datetime || latestAssessment.date,
      ).toLocaleDateString();

      // Calculate average score
      const scores = assessmentData
        .filter((a: any) => a.percentage)
        .map((a: any) => a.percentage);

      if (scores.length > 0) {
        const avg =
          scores.reduce((a: number, b: number) => a + b, 0) / scores.length;
        averageScore = `${Math.round(avg)}%`;
      }
    }

    return {
      ...patient,
      lastAssessment,
      averageScore,
    };
  };

  const patientData = getPatientData();

  const reportSections = [
    {
      id: "summary",
      title: "Executive Summary",
      description: "Brief overview of patient status and key findings",
      required: true,
    },
    {
      id: "assessmentDetails",
      title: "Assessment Details",
      description: "Detailed PedAMP results and clinical observations",
      required: false,
    },
    {
      id: "recommendations",
      title: "Clinical Recommendations",
      description: "Treatment recommendations and next steps",
      required: true,
    },
    {
      id: "progressGraphs",
      title: "Progress Charts",
      description: "Visual representation of developmental progress",
      required: false,
    },
    {
      id: "caregiverFeedback",
      title: "Caregiver Feedback",
      description: "Summary of parent/caregiver observations",
      required: false,
    },
    {
      id: "nextSteps",
      title: "Follow-up Plan",
      description: "Scheduled appointments and future goals",
      required: false,
    },
  ];

  const reportTypes = [
    {
      value: "clinician",
      label: "Clinician Report",
      description: "Technical report for healthcare professionals",
      audience: "Medical professionals, referring physicians",
    },
    {
      value: "family",
      label: "Family Report",
      description: "Simplified report for parents and caregivers",
      audience: "Parents, caregivers, family members",
    },
  ];

  const updateSectionInclusion = (sectionId: string, included: boolean) => {
    setReportConfig((prev) => ({
      ...prev,
      includeStatements: {
        ...prev.includeStatements,
        [sectionId]: included,
      },
    }));
  };

  const handleGenerateReport = async () => {
    setIsGenerating(true);

    // Simulate PDF generation
    await new Promise((resolve) => setTimeout(resolve, 3000));

    console.log("Generating report with config:", reportConfig);

    // In a real app, this would trigger PDF generation and download
    alert(
      `${
        reportConfig.reportType === "family" ? "Family" : "Clinician"
      } report generated successfully! Download will begin shortly.`,
    );

    setIsGenerating(false);
  };

  const getSelectedSectionsCount = () => {
    return Object.values(reportConfig.includeStatements).filter(Boolean).length;
  };

  const canGenerateReport = () => {
    return (
      reportConfig.reportType &&
      reportConfig.clinicianName &&
      getSelectedSectionsCount() > 0
    );
  };

  // Preview content based on report type
  const getPreviewContent = () => {
    if (!reportConfig.reportType) {
      return (
        <div className="text-center p-8 text-gray-500">
          <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>Select report type and sections to preview</p>
        </div>
      );
    }

    const isFamily = reportConfig.reportType === "family";

    return (
      <div className="space-y-6 p-6 bg-white text-sm">
        {/* Header */}
        <div className="text-center border-b border-gray-200 pb-4">
          <h1 className="text-xl font-bold text-gray-900">
            {isFamily ? "Family Summary Report" : "Clinical Assessment Report"}
          </h1>
          <p className="text-gray-600 mt-1">
            PediAudio Pro - Pediatric Audiology Services
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Generated on {reportConfig.reportDate} by{" "}
            {reportConfig.clinicianName}
          </p>
        </div>

        {/* Patient Information */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h2 className="font-semibold text-gray-900 mb-2">
            {isFamily ? "About Your Child" : "Patient Information"}
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="font-medium">Name:</span> {patientData.name}
            </div>
            <div>
              <span className="font-medium">Age:</span> {patientData.age}
            </div>
            <div>
              <span className="font-medium">Date of Birth:</span>{" "}
              {patientData.dateOfBirth}
            </div>
            <div>
              <span className="font-medium">Last Assessment:</span>{" "}
              {patientData.lastAssessment}
            </div>
          </div>
        </div>

        {/* Dynamic Sections */}
        {reportConfig.includeStatements.summary && (
          <div>
            <h2 className="font-semibold text-gray-900 mb-2">
              {isFamily ? "Summary" : "Executive Summary"}
            </h2>
            <p className="text-xs text-gray-700 leading-relaxed">
              {isFamily
                ? "Emma is making excellent progress with her hearing aids. She consistently wears them for 12+ hours daily and shows significant improvement in hearing and speech development. Her latest assessment scores average 83%, which is in the 'excellent' range for her age."
                : "Patient demonstrates significant improvement across all auditory domains since initial fitting 8 months ago. Current PedAMP assessment scores average 83% (range: 78-88%), indicating excellent progress. Hearing aid compliance is optimal with consistent daily wear reported by caregivers."}
            </p>
          </div>
        )}

        {reportConfig.includeStatements.assessmentDetails && (
          <div>
            <h2 className="font-semibold text-gray-900 mb-2">
              {isFamily ? "Test Results" : "Assessment Details"}
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span>Rhythm Pattern Recognition:</span>
                <span className="font-medium text-green-600">88%</span>
              </div>
              <div className="flex justify-between">
                <span>Speech in Noise:</span>
                <span className="font-medium text-green-600">87%</span>
              </div>
              <div className="flex justify-between">
                <span>Melody Contour:</span>
                <span className="font-medium text-green-600">85%</span>
              </div>
              <div className="flex justify-between">
                <span>Sound Detection:</span>
                <span className="font-medium text-green-600">85%</span>
              </div>
            </div>
          </div>
        )}

        {reportConfig.includeStatements.recommendations && (
          <div>
            <h2 className="font-semibold text-gray-900 mb-2">
              {isFamily ? "What's Next" : "Clinical Recommendations"}
            </h2>
            <ul className="list-disc list-inside text-xs text-gray-700 space-y-1">
              <li>
                {isFamily
                  ? "Continue current hearing aid settings - they're working great!"
                  : "Maintain current amplification parameters with bilateral Phonak Sky Link Marvel devices"}
              </li>
              <li>
                {isFamily
                  ? "Keep up the excellent job with daily hearing aid wear"
                  : "Continue monitoring compliance - current usage patterns are optimal"}
              </li>
              <li>
                {isFamily
                  ? "Schedule follow-up appointment in 3 months"
                  : "Schedule routine follow-up assessment in 3 months to monitor continued progress"}
              </li>
            </ul>
          </div>
        )}

        {reportConfig.includeStatements.nextSteps && (
          <div>
            <h2 className="font-semibold text-gray-900 mb-2">
              {isFamily ? "Upcoming Appointments" : "Follow-up Plan"}
            </h2>
            <div className="text-xs text-gray-700 space-y-1">
              <div>• Next routine check: March 15, 2025</div>
              <div>• Annual comprehensive evaluation: October 2025</div>
              <div>
                • Contact office if concerns arise before scheduled appointments
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-gray-200 pt-4 text-xs text-gray-500">
          <p>
            This report was generated by PediAudio Pro on{" "}
            {reportConfig.reportDate}. For questions about this report, please
            contact our office at (555) 123-4567.
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to={patientId ? `/patient/${patientId}` : "/clinician"}>
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  {patientId
                    ? `Back to ${currentPatient.name}`
                    : "Back to Dashboard"}
                </Button>
              </Link>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Generate Clinical Report
                </h1>
                <p className="text-gray-600 text-sm">
                  Create professional reports for patients and families
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const templates = [
                    "Standard Report",
                    "Detailed Assessment",
                    "Family Summary",
                  ];
                  const selected = prompt(
                    `Available templates:\n${templates.map((t, i) => `${i + 1}. ${t}`).join("\n")}\n\nEnter template number (1-3):`,
                  );
                  if (selected && templates[parseInt(selected) - 1]) {
                    alert(
                      `Template "${templates[parseInt(selected) - 1]}" applied!`,
                    );
                  }
                }}
              >
                <Settings className="h-4 w-4 mr-2" />
                Templates
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewMode(!previewMode)}
              >
                <Eye className="h-4 w-4 mr-2" />
                {previewMode ? "Hide" : "Show"} Preview
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Configuration Panel */}
          <div className="space-y-6">
            {/* Patient Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-medical-500" />
                  Patient Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-medical-100 text-medical-700">
                      {reportConfig.patientName
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">
                      {reportConfig.patientName}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Patient ID: {reportConfig.patientId}
                    </p>
                  </div>
                  <Badge variant="secondary">4y 7m</Badge>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="reportDate" className="text-sm font-medium">
                      Report Date
                    </Label>
                    <Input
                      id="reportDate"
                      type="date"
                      value={reportConfig.reportDate}
                      onChange={(e) =>
                        setReportConfig((prev) => ({
                          ...prev,
                          reportDate: e.target.value,
                        }))
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="clinicianName"
                      className="text-sm font-medium"
                    >
                      Clinician Name
                    </Label>
                    <Input
                      id="clinicianName"
                      value={reportConfig.clinicianName}
                      onChange={(e) =>
                        setReportConfig((prev) => ({
                          ...prev,
                          clinicianName: e.target.value,
                        }))
                      }
                      placeholder="Enter clinician name"
                      className="mt-1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Report Type Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-medical-500" />
                  Report Type
                </CardTitle>
                <CardDescription>
                  Choose the appropriate report format for your audience
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-3">
                  {reportTypes.map((type) => (
                    <button
                      key={type.value}
                      onClick={() =>
                        setReportConfig((prev) => ({
                          ...prev,
                          reportType: type.value,
                        }))
                      }
                      className={`p-4 rounded-lg border-2 text-left transition-all ${
                        reportConfig.reportType === type.value
                          ? "border-medical-500 bg-medical-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">
                          {type.label}
                        </h4>
                        {reportConfig.reportType === type.value && (
                          <CheckCircle className="h-5 w-5 text-medical-500" />
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-1">
                        {type.description}
                      </p>
                      <p className="text-xs text-gray-500">
                        Audience: {type.audience}
                      </p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Section Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-medical-500" />
                  Report Sections
                </CardTitle>
                <CardDescription>
                  Select which sections to include in the report
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {reportSections.map((section) => (
                    <div
                      key={section.id}
                      className="flex items-start gap-3 p-3 rounded-lg border border-gray-200"
                    >
                      <Checkbox
                        id={section.id}
                        checked={
                          reportConfig.includeStatements[
                            section.id as keyof typeof reportConfig.includeStatements
                          ]
                        }
                        onCheckedChange={(checked) =>
                          updateSectionInclusion(section.id, checked as boolean)
                        }
                        disabled={section.required}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Label
                            htmlFor={section.id}
                            className="font-medium text-gray-900 cursor-pointer"
                          >
                            {section.title}
                          </Label>
                          {section.required && (
                            <Badge variant="secondary" className="text-xs">
                              Required
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {section.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>{getSelectedSectionsCount()}</strong> sections
                    selected for inclusion in the report.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Custom Notes */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-medical-500" />
                  Additional Notes
                </CardTitle>
                <CardDescription>
                  Add any custom observations or comments (optional)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={reportConfig.customNotes}
                  onChange={(e) =>
                    setReportConfig((prev) => ({
                      ...prev,
                      customNotes: e.target.value,
                    }))
                  }
                  placeholder="Enter any additional notes, special observations, or custom recommendations..."
                  className="min-h-[100px]"
                />
              </CardContent>
            </Card>

            {/* Generate Button */}
            <Card className="bg-gradient-to-r from-medical-500 to-blue-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-lg mb-1">
                      Ready to Generate Report
                    </h3>
                    <p className="text-blue-100 text-sm">
                      {reportConfig.reportType === "family"
                        ? "Family-friendly report with simplified language"
                        : "Detailed clinical report for healthcare professionals"}
                    </p>
                  </div>
                  <Button
                    size="lg"
                    onClick={handleGenerateReport}
                    disabled={!canGenerateReport() || isGenerating}
                    className="bg-white text-medical-600 hover:bg-gray-100 px-8 py-3"
                  >
                    {isGenerating ? (
                      <>
                        <div className="animate-spin h-5 w-5 border-2 border-medical-600 border-t-transparent rounded-full mr-2" />
                        Generating PDF...
                      </>
                    ) : (
                      <>
                        <Download className="h-5 w-5 mr-2" />
                        Generate PDF Report
                      </>
                    )}
                  </Button>
                </div>
                {!canGenerateReport() && !isGenerating && (
                  <p className="text-blue-200 text-sm mt-2">
                    Please select report type and at least one section to
                    generate.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Preview Panel */}
          {previewMode && (
            <div className="lg:sticky lg:top-24 lg:h-fit">
              <Card className="min-h-[600px]">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Eye className="h-5 w-5 text-medical-500" />
                      Report Preview
                    </CardTitle>
                    <CardDescription>
                      Live preview of your report configuration
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.print()}
                    >
                      <Printer className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (navigator.share) {
                          navigator.share({
                            title: "Clinical Report Preview",
                            text: "Report preview for patient assessment",
                            url: window.location.href,
                          });
                        } else {
                          navigator.clipboard.writeText(window.location.href);
                          alert("Link copied to clipboard!");
                        }
                      }}
                    >
                      <Share className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="border border-gray-200 rounded-lg bg-gray-50 max-h-[700px] overflow-y-auto">
                    {getPreviewContent()}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
