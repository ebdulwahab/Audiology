import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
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
  Volume2,
  TrendingUp,
  CheckCircle,
} from "lucide-react";

/* ---------------------- helpers ---------------------- */
const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE || "http://localhost:3000";

/** Tries to read the patientId from:
 *   1) URL query  => ?patientId=XXXXX
 *   2) Path like  => /patient/XXXXX/...
 * Falls back to "EM" (your old sample id) if nothing is found.
 */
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
  return "Clinician"; // simple default so the file compiles
}

/* ---------------------- component ---------------------- */
export default function AbrForm() {
  const navigate = useNavigate();
  const resolvedPatientId = getPatientIdFromLocation();

  const [formData, setFormData] = useState({
    // Patient Information
    patientId: resolvedPatientId,
    patientName: "Emma Martinez",
    dateOfBirth: "2019-06-15",
    assessmentDate: new Date().toISOString().split("T")[0],
    audiologist: getDefaultClinician(),
    parentName: "",
    relationship: "mother",

    // Device Information
    deviceType: "",
    deviceModel: "",
    fittingDate: "",
    dailyUseHours: "",

    // ABR Responses (scale 1-7)
    responses: {} as Record<string, number>,

    // Additional Information
    deviceSatisfaction: "",
    mainBenefits: "",
    mainChallenges: "",
    additionalComments: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState<string | null>(null);

  // Amplification Benefit Questionnaire Questions
  const abrQuestions = [
    {
      category: "Speech Understanding",
      questions: [
        "How well does your child understand speech in quiet environments with their hearing device?",
        "How well does your child understand speech in noisy environments with their hearing device?",
        "How well does your child understand speech from a distance with their hearing device?",
        "How well does your child understand speech from different speakers (male, female, children) with their hearing device?",
      ],
    },
    {
      category: "Sound Quality and Comfort",
      questions: [
        "How comfortable are sounds when your child is wearing their hearing device?",
        "How natural do sounds appear to be to your child when wearing their hearing device?",
        "How well does your child tolerate loud sounds when wearing their hearing device?",
        "How satisfied are you with the sound quality of your child's hearing device?",
      ],
    },
    {
      category: "Daily Life Benefits",
      questions: [
        "How much does the hearing device help your child in social situations?",
        "How much does the hearing device help your child at school or daycare?",
        "How much does the hearing device help your child enjoy music and entertainment?",
        "How much does the hearing device help your child feel more confident in communication?",
      ],
    },
    {
      category: "Device Usage and Satisfaction",
      questions: [
        "How willing is your child to wear their hearing device daily?",
        "How easy is it to manage and maintain your child's hearing device?",
        "How satisfied are you with the battery life of the hearing device?",
        "How satisfied are you overall with your child's hearing device?",
      ],
    },
  ];

  const responseOptions = [
    { value: 1, label: "Not at all", color: "text-red-600" },
    { value: 2, label: "A little", color: "text-red-500" },
    { value: 3, label: "Somewhat", color: "text-orange-600" },
    { value: 4, label: "Moderately", color: "text-yellow-600" },
    { value: 5, label: "Considerably", color: "text-blue-600" },
    { value: 6, label: "Very much", color: "text-green-600" },
    { value: 7, label: "Extremely", color: "text-green-700" },
  ];

  const updateResponse = (questionIndex: number, response: number) => {
    setFormData((prev) => ({
      ...prev,
      responses: {
        ...prev.responses,
        [questionIndex]: response,
      },
    }));
  };

  const updateFormField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const getTotalQuestions = () =>
    abrQuestions.reduce((total, category) => total + category.questions.length, 0);

  const getCompletedCount = () => Object.keys(formData.responses).length;

  const getProgressPercentage = () =>
    (getCompletedCount() / getTotalQuestions()) * 100;

  const calculateAverageScore = () => {
    const responses = Object.values(formData.responses);
    if (responses.length === 0) return 0;
    return responses.reduce((sum, score) => sum + score, 0) / responses.length;
  };

  const getCategoryScore = (categoryIndex: number) => {
    const startIndex = abrQuestions
      .slice(0, categoryIndex)
      .reduce((sum, cat) => sum + cat.questions.length, 0);
    const categoryLength = abrQuestions[categoryIndex].questions.length;

    const categoryResponses: number[] = [];
    for (let i = startIndex; i < startIndex + categoryLength; i++) {
      if (formData.responses[i] !== undefined) {
        categoryResponses.push(formData.responses[i]);
      }
    }
    if (categoryResponses.length === 0) return 0;
    return categoryResponses.reduce((s, v) => s + v, 0) / categoryResponses.length;
  };

  const canSubmit = () =>
    getCompletedCount() === getTotalQuestions() &&
    !!formData.audiologist &&
    !!formData.parentName &&
    !!formData.deviceType;

  const getScoreInterpretation = (score: number) => {
    if (score >= 6) return { text: "Excellent Benefit", color: "text-green-700" };
    if (score >= 5) return { text: "Very Good Benefit", color: "text-green-600" };
    if (score >= 4) return { text: "Good Benefit", color: "text-blue-600" };
    if (score >= 3) return { text: "Moderate Benefit", color: "text-yellow-600" };
    if (score >= 2) return { text: "Limited Benefit", color: "text-orange-600" };
    return { text: "Poor Benefit", color: "text-red-600" };
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit()) return;
    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitOk(null);

    const averageScore = Number(calculateAverageScore().toFixed(2));

    // Build payload for backend: /api/forms
    const payload = {
      patientId: formData.patientId,          // IMPORTANT: this will be Mongo ObjectId in real data
      formType: "ABR" as const,
      answers: {
        // store all form inputs (you can tailor later if needed)
        patientName: formData.patientName,
        dateOfBirth: formData.dateOfBirth,
        assessmentDate: formData.assessmentDate,
        audiologist: formData.audiologist,
        parentName: formData.parentName,
        relationship: formData.relationship,
        deviceType: formData.deviceType,
        deviceModel: formData.deviceModel,
        fittingDate: formData.fittingDate,
        dailyUseHours: formData.dailyUseHours,
        responses: formData.responses,
        deviceSatisfaction: formData.deviceSatisfaction,
        mainBenefits: formData.mainBenefits,
        mainChallenges: formData.mainChallenges,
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
        const msg = detail?.message || `Request failed (${res.status})`;
        throw new Error(msg);
      }

      setSubmitOk("Assessment saved successfully.");
      // Navigate back to patient profile (uses the resolved patientId)
      navigate(`/patient/${formData.patientId}`);
    } catch (err: any) {
      setSubmitError(err?.message || "Failed to submit assessment.");
    } finally {
      setIsSubmitting(false);
    }
  }

  let questionIndex = 0;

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
                  Amplification Benefit Questionnaire
                </h1>
                <p className="text-gray-600 text-sm">
                  Assessment of hearing device benefit and satisfaction
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary">
                Progress: {Math.round(getProgressPercentage())}%
              </Badge>
              <Badge variant="outline">
                Avg Score: {calculateAverageScore().toFixed(1)}/7.0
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

        {/* Device Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Volume2 className="h-5 w-5 text-medical-500" />
              Hearing Device Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="deviceType" className="text-sm font-medium">
                Device Type
              </Label>
              <Select
                value={formData.deviceType}
                onValueChange={(value) => updateFormField("deviceType", value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select device type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hearing_aid_unilateral">
                    Hearing Aid (Unilateral)
                  </SelectItem>
                  <SelectItem value="hearing_aid_bilateral">
                    Hearing Aid (Bilateral)
                  </SelectItem>
                  <SelectItem value="cochlear_implant_unilateral">
                    Cochlear Implant (Unilateral)
                  </SelectItem>
                  <SelectItem value="cochlear_implant_bilateral">
                    Cochlear Implant (Bilateral)
                  </SelectItem>
                  <SelectItem value="mixed">
                    Mixed (Hearing Aid + Cochlear Implant)
                  </SelectItem>
                  <SelectItem value="bone_conduction">
                    Bone Conduction Device
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="deviceModel" className="text-sm font-medium">
                Device Model/Brand
              </Label>
              <Input
                id="deviceModel"
                value={formData.deviceModel}
                onChange={(e) => updateFormField("deviceModel", e.target.value)}
                placeholder="e.g., Phonak Sky Link Marvel"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="fittingDate" className="text-sm font-medium">
                Initial Fitting Date
              </Label>
              <Input
                id="fittingDate"
                type="date"
                value={formData.fittingDate}
                onChange={(e) => updateFormField("fittingDate", e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="dailyUseHours" className="text-sm font-medium">
                Daily Use (hours)
              </Label>
              <Input
                id="dailyUseHours"
                type="number"
                min="0"
                max="24"
                value={formData.dailyUseHours}
                onChange={(e) =>
                  updateFormField("dailyUseHours", e.target.value)
                }
                placeholder="Hours per day"
                className="mt-1"
              />
            </div>
          </CardContent>
        </Card>

        {/* Progress Indicator */}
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

        {/* ABR Questions by Category */}
        <div className="space-y-6 mb-6">
          {abrQuestions.map((category, categoryIndex) => {
            const categoryScore = getCategoryScore(categoryIndex);
            const interpretation = getScoreInterpretation(categoryScore);

            return (
              <Card key={categoryIndex}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-medical-500" />
                      {category.category}
                    </CardTitle>
                    {categoryScore > 0 && (
                      <div className="text-right">
                        <Badge
                          variant="outline"
                          className={interpretation.color}
                        >
                          {categoryScore.toFixed(1)}/7.0
                        </Badge>
                        <p className={`text-xs mt-1 ${interpretation.color}`}>
                          {interpretation.text}
                        </p>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {category.questions.map((question, qIndex) => {
                      const currentQuestionIndex = questionIndex++;
                      const currentResponse =
                        (formData.responses as any)[currentQuestionIndex];

                      return (
                        <div
                          key={qIndex}
                          className="p-4 border border-gray-200 rounded-lg"
                        >
                          <h4 className="text-sm font-medium text-gray-900 mb-3">
                            {currentQuestionIndex + 1}. {question}
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
                            {responseOptions.map((option) => (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() =>
                                  updateResponse(
                                    currentQuestionIndex,
                                    option.value
                                  )
                                }
                                className={`p-2 rounded-md text-sm font-medium transition-colors border ${
                                  currentResponse === option.value
                                    ? "bg-medical-500 text-white border-medical-500"
                                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                                }`}
                              >
                                <div className="text-center">
                                  <div className="font-semibold text-lg">
                                    {option.value}
                                  </div>
                                  <div className="text-xs mt-1">
                                    {option.label}
                                  </div>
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
                                }{" "}
                                ({currentResponse}/7)
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Additional Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Volume2 className="h-5 w-5 text-medical-500" />
              Additional Feedback
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label
                htmlFor="deviceSatisfaction"
                className="text-sm font-medium"
              >
                Overall Device Satisfaction
              </Label>
              <Select
                value={formData.deviceSatisfaction}
                onValueChange={(value) =>
                  updateFormField("deviceSatisfaction", value)
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select satisfaction level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="very_dissatisfied">
                    Very Dissatisfied
                  </SelectItem>
                  <SelectItem value="dissatisfied">Dissatisfied</SelectItem>
                  <SelectItem value="neutral">Neutral</SelectItem>
                  <SelectItem value="satisfied">Satisfied</SelectItem>
                  <SelectItem value="very_satisfied">Very Satisfied</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="mainBenefits" className="text-sm font-medium">
                Main Benefits Experienced
              </Label>
              <Textarea
                id="mainBenefits"
                value={formData.mainBenefits}
                onChange={(e) =>
                  updateFormField("mainBenefits", e.target.value)
                }
                placeholder="Describe the main benefits your child has experienced with their hearing device..."
                className="mt-1 min-h-[80px]"
              />
            </div>
            <div>
              <Label htmlFor="mainChallenges" className="text-sm font-medium">
                Main Challenges or Concerns
              </Label>
              <Textarea
                id="mainChallenges"
                value={formData.mainChallenges}
                onChange={(e) =>
                  updateFormField("mainChallenges", e.target.value)
                }
                placeholder="Describe any challenges or concerns with the hearing device..."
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
                placeholder="Any additional comments or observations..."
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
                  Average Score: {calculateAverageScore().toFixed(1)}/7.0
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
                      "abrFormDraft",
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
            {submitOk && (
              <p className="text-white text-sm mt-2">{submitOk}</p>
            )}
            {submitError && (
              <p className="text-red-200 text-sm mt-2">Error: {submitError}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
