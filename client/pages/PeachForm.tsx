import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import { Separator } from "../components/ui/separator";
import {
  ArrowLeft,
  Save,
  Send,
  User,
  Ear,
  Users,
  CheckCircle,
} from "lucide-react";

/* ---------------------- helpers ---------------------- */
const API_BASE: string =
  (import.meta as any)?.env?.VITE_API_BASE || "http://localhost:3000";

function getPatientIdFromLocation(): string {
  try {
    const url = new URL(window.location.href);
    const q = url.searchParams.get("patientId");
    if (q) return q;
    const parts = window.location.pathname.split("/").filter(Boolean);
    const i = parts.indexOf("patient");
    if (i !== -1 && parts[i + 1]) return parts[i + 1];
  } catch {}
  return "EM";
}

function getDefaultClinician() {
  return "Clinician";
}

/* ---------------------- types ---------------------- */
type ResponsesMap = Record<number, number>;

interface PeachFormState {
  patientId: string;
  patientName: string;
  dateOfBirth: string;
  assessmentDate: string;
  audiologist: string;
  parentName: string;
  relationship: string;
  responses: ResponsesMap;
  listeningEnvironment: string;
  communicationConcerns: string;
  additionalComments: string;
}

/* ---------------------- component ---------------------- */
export default function PeachForm() {
  const navigate = useNavigate();
  const resolvedPatientId = getPatientIdFromLocation();

  const [formData, setFormData] = useState<PeachFormState>(() => {
    const saved = localStorage.getItem("peach-draft");
    if (saved) {
      try {
        return JSON.parse(saved) as PeachFormState;
      } catch {}
    }
    return {
      // Patient Information
      patientId: resolvedPatientId,
      patientName: "Emma Martinez",
      dateOfBirth: "2019-06-15",
      assessmentDate: new Date().toISOString().split("T")[0],
      audiologist: getDefaultClinician(),
      parentName: "",
      relationship: "mother",

      // Responses (1-5)
      responses: {},

      // Additional Information
      listeningEnvironment: "",
      communicationConcerns: "",
      additionalComments: "",
    };
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState<string | null>(null);

  // Questions
  const peachQuestions: string[] = [
    "Does your child respond to his/her name when called?",
    "Does your child respond to sounds in the environment (e.g., phone ringing, doorbell)?",
    "Does your child understand simple instructions?",
    "Does your child use speech to communicate with you?",
    "Does your child join in and follow conversations at home?",
    "Does your child join in and follow conversations in a quiet situation outside the home?",
    "Does your child join in and follow conversations in a noisy situation (e.g., car, café)?",
    "Does your child participate in group activities with other children (e.g., playgroup)?",
    "Does your child enjoy listening to music or watching television?",
    "Does your child speak clearly so that others can understand him/her?",
    "Does your child show interest in communicating with others?",
  ];

  const responseOptions: { value: 1 | 2 | 3 | 4 | 5; label: string }[] = [
    { value: 1, label: "Never" },
    { value: 2, label: "Rarely" },
    { value: 3, label: "Sometimes" },
    { value: 4, label: "Often" },
    { value: 5, label: "Always" },
  ];

  /* ---------------------- state helpers ---------------------- */
  const updateResponse = (questionIndex: number, response: number) => {
    setFormData((prev) => ({
      ...prev,
      responses: {
        ...prev.responses,
        [questionIndex]: response,
      },
    }));
  };

  const updateFormField = (field: keyof PeachFormState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const getTotalQuestions = () => peachQuestions.length;

  const getCompletedCount = () => Object.keys(formData.responses).length;

  const getProgressPercentage = () =>
    (getCompletedCount() / getTotalQuestions()) * 100;

  const calculateAverageScore = (): number => {
    const values: number[] = Object.values(formData.responses).map((n) =>
      typeof n === "number" ? n : Number(n)
    );
    if (values.length === 0) return 0;
    const sum = values.reduce((acc: number, v: number) => acc + v, 0);
    return sum / values.length;
  };

  const canSubmit = (): boolean =>
    getCompletedCount() === getTotalQuestions() &&
    !!formData.audiologist &&
    !!formData.parentName;

  const getScoreInterpretation = (
    score: number
  ): { text: string; color: string } => {
    if (score >= 4.5)
      return { text: "Excellent Performance", color: "text-green-600" };
    if (score >= 3.5)
      return { text: "Good Performance", color: "text-blue-600" };
    if (score >= 2.5)
      return { text: "Fair Performance", color: "text-yellow-600" };
    if (score >= 1.5)
      return { text: "Poor Performance", color: "text-orange-600" };
    return { text: "Very Poor Performance", color: "text-red-600" };
  };

  /* ---------------------- submit ---------------------- */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit()) return;

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitOk(null);

    const averageScore = Number(calculateAverageScore().toFixed(2));

    const payload = {
      patientId: formData.patientId,
      formType: "PEACH" as const,
      answers: {
        patientName: formData.patientName,
        dateOfBirth: formData.dateOfBirth,
        assessmentDate: formData.assessmentDate,
        audiologist: formData.audiologist,
        parentName: formData.parentName,
        relationship: formData.relationship,
        responses: formData.responses,
        listeningEnvironment: formData.listeningEnvironment,
        communicationConcerns: formData.communicationConcerns,
        additionalComments: formData.additionalComments,
      },
      score: averageScore,
    };

    try {
      const res = await fetch(`${API_BASE}/api/forms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        const msg = (detail && detail.message) || `Request failed (${res.status})`;
        throw new Error(msg);
      }

      localStorage.removeItem("peach-draft");
      setSubmitOk("PEACH assessment saved successfully.");
      navigate(`/patient/${formData.patientId}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to submit assessment.";
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  let questionIndex = 0;

  /* ---------------------- UI ---------------------- */
  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to={`/patient/${formData.patientId}`}>
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Patient Profile
                </Button>
              </Link>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  PEACH Questionnaire
                </h1>
                <p className="text-gray-600 text-sm">
                  Parent evaluation of your child's hearing and communication
                  performance
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary">
                Progress: {Math.round(getProgressPercentage())}%
              </Badge>
              <Badge variant="outline">
                Avg Score: {calculateAverageScore().toFixed(1)}/5.0
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Patient Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-medical-500" />
              Patient & Assessment Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="patientName" className="text-sm font-medium">
                Patient Name
              </Label>
              <Input
                id="patientName"
                value={formData.patientName}
                onChange={(e) => updateFormField("patientName", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="dateOfBirth" className="text-sm font-medium">
                Date of Birth
              </Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => updateFormField("dateOfBirth", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="assessmentDate" className="text-sm font-medium">
                Assessment Date
              </Label>
              <Input
                id="assessmentDate"
                type="date"
                value={formData.assessmentDate}
                onChange={(e) =>
                  updateFormField("assessmentDate", e.target.value)
                }
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="audiologist" className="text-sm font-medium">
                Audiologist
              </Label>
              <Input
                id="audiologist"
                value={formData.audiologist}
                onChange={(e) => updateFormField("audiologist", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="parentName" className="text-sm font-medium">
                Parent/Caregiver Name
              </Label>
              <Input
                id="parentName"
                value={formData.parentName}
                onChange={(e) => updateFormField("parentName", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="relationship" className="text-sm font-medium">
                Relationship
              </Label>
              <Select
                value={formData.relationship}
                onValueChange={(value) =>
                  updateFormField("relationship", value)
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mother">Mother</SelectItem>
                  <SelectItem value="father">Father</SelectItem>
                  <SelectItem value="guardian">Guardian</SelectItem>
                  <SelectItem value="grandparent">Grandparent</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Progress */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">
                Assessment Progress
              </span>
              <span className="text-sm text-gray-600">
                {getCompletedCount()} of {getTotalQuestions()} questions
                completed
              </span>
            </div>
            <Progress value={getProgressPercentage()} className="h-2" />
          </CardContent>
        </Card>

        {/* Questions */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ear className="h-5 w-5 text-medical-500" />
              PEACH Questionnaire
            </CardTitle>
            <CardDescription>
              As a parent/caregiver, please rate how often your child
              demonstrates each behavior in daily life. Use the scale:
              Never, Rarely, Sometimes, Often, Always
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {peachQuestions.map((question, index) => {
                const currentResponse: number | undefined =
                  formData.responses[index];

                return (
                  <div
                    key={index}
                    className="p-4 border border-gray-200 rounded-lg"
                  >
                    <h4 className="text-sm font-medium text-gray-900 mb-3">
                      {index + 1}. {question}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                      {responseOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => updateResponse(index, option.value)}
                          className={`p-3 rounded-md text-sm font-medium transition-colors border ${
                            currentResponse === option.value
                              ? "bg-medical-500 text-white border-medical-500"
                              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                          }`}
                        >
                          <div className="text-center">
                            <div className="font-semibold">{option.value}</div>
                            <div className="text-xs mt-1">{option.label}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                    {currentResponse !== undefined && (
                      <div className="mt-2 flex items-center gap-1 text-sm">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-gray-600">
                          Answered:{" "}
                          {
                            responseOptions.find(
                              (opt) => opt.value === currentResponse
                            )?.label
                          }
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Additional Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-medical-500" />
              Additional Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label
                htmlFor="listeningEnvironment"
                className="text-sm font-medium"
              >
                Primary Listening Environment
              </Label>
              <Select
                value={formData.listeningEnvironment}
                onValueChange={(value) =>
                  updateFormField("listeningEnvironment", value)
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select primary environment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="home">Home</SelectItem>
                  <SelectItem value="school">School/Daycare</SelectItem>
                  <SelectItem value="both">Both Home and School</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label
                htmlFor="communicationConcerns"
                className="text-sm font-medium"
              >
                Main Communication Concerns
              </Label>
              <Textarea
                id="communicationConcerns"
                value={formData.communicationConcerns}
                onChange={(e) =>
                  updateFormField("communicationConcerns", e.target.value)
                }
                placeholder="Describe any specific communication challenges or concerns..."
                className="mt-1 min-h-[80px]"
              />
            </div>
            <div>
              <Label
                htmlFor="additionalComments"
                className="text-sm font-medium"
              >
                Additional Comments
              </Label>
              <Textarea
                id="additionalComments"
                value={formData.additionalComments}
                onChange={(e) =>
                  updateFormField("additionalComments", e.target.value)
                }
                placeholder="Any additional observations or comments..."
                className="mt-1 min-h-[80px]"
              />
            </div>
          </CardContent>
        </Card>

        {/* Submit Section */}
        <Card className="bg-gradient-to-r from-medical-500 to-blue-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg mb-1">
                  Assessment Complete
                </h3>
                <p className="text-blue-100 text-sm">
                  Average Score: {calculateAverageScore().toFixed(1)}/5.0
                  {calculateAverageScore() > 0 && (
                    <span className="ml-2">
                      ({getScoreInterpretation(calculateAverageScore()).text})
                    </span>
                  )}
                </p>
              </div>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="bg-white text-medical-600 border-white hover:bg-gray-100"
                  disabled={isSubmitting}
                  onClick={() => {
                    localStorage.setItem(
                      "peach-draft",
                      JSON.stringify(formData)
                    );
                    setSubmitOk("Draft saved locally on this device.");
                    setSubmitError(null);
                  }}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Draft
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!canSubmit() || isSubmitting}
                  className="bg-white text-medical-600 hover:bg-gray-100"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-medical-600 border-t-transparent rounded-full mr-2" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Submit Assessment
                    </>
                  )}
                </Button>
              </div>
            </div>
            {!canSubmit() && !isSubmitting && (
              <p className="text-blue-200 text-sm mt-2">
                Please complete all questions and required fields to submit.
              </p>
            )}
            {submitOk && <p className="text-white text-sm mt-2">{submitOk}</p>}
            {submitError && (
              <p className="text-red-200 text-sm mt-2">Error: {submitError}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
