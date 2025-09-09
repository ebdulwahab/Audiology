// client/src/pages/CaregiverFollowUp.tsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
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
import { Badge } from "../components/ui/badge";
import { Separator } from "../components/ui/separator";
import {
  ArrowLeft,
  Send,
  Heart,
  MessageCircle,
  User,
} from "lucide-react";

const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE || "http://localhost:3000";

type EmojiValue = "rarely" | "sometimes" | "often" | "usually" | "always";

type EmojiOption = {
  value: EmojiValue;
  emoji: string;
  label: string;
  description: string;
};

type QuestionId =
  | "hearingAidWear"
  | "respondsToName"
  | "followsInstructions"
  | "speechClarity"
  | "socialInteraction"
  | "schoolPerformance";

type Question = {
  id: QuestionId;
  title: string;
  subtitle: string;
  options: EmojiOption[];
};

type FormState = {
  childName: string;
  caregiverName: string;
  followUpDate: string; // yyyy-mm-dd
  hearingAidWear: EmojiValue | "";
  respondsToName: EmojiValue | "";
  followsInstructions: EmojiValue | "";
  speechClarity: EmojiValue | "";
  socialInteraction: EmojiValue | "";
  schoolPerformance: EmojiValue | "";
  generalNotes: string;
  concerns: string;
};

export default function CaregiverFollowUp() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const patientId = searchParams.get("patient") || "";

  const [formData, setFormData] = useState<FormState>({
    childName: "",
    caregiverName: "",
    followUpDate: new Date().toISOString().split("T")[0],
    hearingAidWear: "",
    respondsToName: "",
    followsInstructions: "",
    speechClarity: "",
    socialInteraction: "",
    schoolPerformance: "",
    generalNotes: "",
    concerns: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [childNameLocked, setChildNameLocked] = useState(false);

  // Prefill caregiver name from localStorage if present
  useEffect(() => {
    try {
      const raw = localStorage.getItem("currentUser");
      if (raw) {
        const cu = JSON.parse(raw);
        if (cu?.name && !formData.caregiverName) {
          setFormData((prev) => ({ ...prev, caregiverName: cu.name }));
        }
      }
    } catch {
      /* ignore */
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Prefill child name if a patientId is provided
  useEffect(() => {
    let cancelled = false;
    async function prefillChild() {
      if (!patientId) return;
      try {
        const res = await fetch(`${API_BASE}/api/patients/${patientId}`);
        if (!res.ok) throw new Error("not found");
        const patient = await res.json();
        if (!cancelled && patient?.name) {
          setFormData((prev) => ({ ...prev, childName: patient.name }));
          setChildNameLocked(true);
        }
      } catch {
        // If endpoint not available or patient not found, leave field editable
        setChildNameLocked(false);
      }
    }
    prefillChild();
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  const emojiQuestions: Question[] = useMemo(
    () => [
      {
        id: "hearingAidWear",
        title: "How often does your child wear their hearing aids?",
        subtitle: "Please select the option that best describes daily use",
        options: [
          { value: "rarely", emoji: "😔", label: "Rarely", description: "1-2 hours per day" },
          { value: "sometimes", emoji: "😐", label: "Sometimes", description: "3-5 hours per day" },
          { value: "often", emoji: "🙂", label: "Often", description: "6-8 hours per day" },
          { value: "usually", emoji: "😊", label: "Usually", description: "9-11 hours per day" },
          { value: "always", emoji: "😄", label: "Always", description: "12+ hours per day" },
        ],
      },
      {
        id: "respondsToName",
        title: "How often does your child respond when you call their name?",
        subtitle: "When wearing their hearing aids",
        options: [
          { value: "rarely", emoji: "😟", label: "Rarely", description: "1-2 times out of 10" },
          { value: "sometimes", emoji: "😕", label: "Sometimes", description: "3-4 times out of 10" },
          { value: "often", emoji: "🙂", label: "Often", description: "5-7 times out of 10" },
          { value: "usually", emoji: "😊", label: "Usually", description: "8-9 times out of 10" },
          { value: "always", emoji: "😄", label: "Always", description: "10 times out of 10" },
        ],
      },
      {
        id: "followsInstructions",
        title: "How well does your child follow simple instructions?",
        subtitle: "Like 'come here' or 'sit down'",
        options: [
          { value: "rarely", emoji: "😞", label: "Rarely", description: "Needs many repetitions" },
          { value: "sometimes", emoji: "😐", label: "Sometimes", description: "Needs some repetition" },
          { value: "often", emoji: "🙂", label: "Often", description: "Usually understands" },
          { value: "usually", emoji: "😊", label: "Usually", description: "Almost always understands" },
          { value: "always", emoji: "🤗", label: "Always", description: "Understands immediately" },
        ],
      },
      {
        id: "speechClarity",
        title: "How clear is your child's speech to family members?",
        subtitle: "When they try to talk to you",
        options: [
          { value: "rarely", emoji: "😰", label: "Hard to understand", description: "Rarely clear" },
          { value: "sometimes", emoji: "😕", label: "Sometimes clear", description: "Some words clear" },
          { value: "often", emoji: "🙂", label: "Often clear", description: "Most words clear" },
          { value: "usually", emoji: "😊", label: "Usually clear", description: "Very clear" },
          { value: "always", emoji: "😁", label: "Always clear", description: "Crystal clear" },
        ],
      },
      {
        id: "socialInteraction",
        title: "How does your child interact with other children?",
        subtitle: "At school, playground, or with siblings",
        options: [
          { value: "rarely", emoji: "😞", label: "Shy/Withdrawn", description: "Prefers to play alone" },
          { value: "sometimes", emoji: "😐", label: "Sometimes joins", description: "Plays with others occasionally" },
          { value: "often", emoji: "🙂", label: "Often plays", description: "Enjoys group activities" },
          { value: "usually", emoji: "😊", label: "Very social", description: "Actively seeks friends" },
          { value: "always", emoji: "🤗", label: "Social butterfly", description: "Leader in group activities" },
        ],
      },
      {
        id: "schoolPerformance",
        title: "How is your child doing at school or daycare?",
        subtitle: "According to teachers or caregivers",
        options: [
          { value: "rarely", emoji: "😰", label: "Struggling", description: "Having difficulties" },
          { value: "sometimes", emoji: "😕", label: "Some challenges", description: "Good days and bad days" },
          { value: "often", emoji: "🙂", label: "Doing well", description: "Meeting expectations" },
          { value: "usually", emoji: "😊", label: "Doing great", description: "Exceeding expectations" },
          { value: "always", emoji: "🌟", label: "Excellent", description: "Top of the class" },
        ],
      },
    ],
    []
  );

  function updateFormData<K extends keyof FormState>(field: K, value: FormState[K]) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  const completedQuestions = useMemo(
    () =>
      emojiQuestions.filter((q) => {
        const v = formData[q.id];
        return v !== "" && v !== undefined && v !== null;
      }).length,
    [emojiQuestions, formData]
  );

  const progressPercentage = (completedQuestions / emojiQuestions.length) * 100;

  function getSelectedEmoji(questionId: QuestionId) {
    const value = formData[questionId];
    const question = emojiQuestions.find((q) => q.id === questionId);
    const option = question?.options.find((opt) => opt.value === value);
    return option ? option.emoji : "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!formData.childName.trim()) {
      alert("Please enter your child's name.");
      return;
    }
    if (!formData.caregiverName.trim()) {
      alert("Please enter your name.");
      return;
    }
    if (progressPercentage < 100) {
      alert("Please answer all questions before submitting.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        patientId: patientId || undefined,
        formType: "CAREGIVER_FOLLOWUP",
        status: "completed",
        createdDate: new Date().toISOString(),
        answers: {
          childName: formData.childName,
          caregiverName: formData.caregiverName,
          followUpDate: formData.followUpDate,
          hearingAidWear: formData.hearingAidWear,
          respondsToName: formData.respondsToName,
          followsInstructions: formData.followsInstructions,
          speechClarity: formData.speechClarity,
          socialInteraction: formData.socialInteraction,
          schoolPerformance: formData.schoolPerformance,
          generalNotes: formData.generalNotes,
          concerns: formData.concerns,
        },
      };

      const res = await fetch(`${API_BASE}/api/forms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        throw new Error(detail?.message || `Submit failed (${res.status})`);
      }

      alert("Thank you! Your follow-up has been submitted successfully. Your audiologist will review this information.");
      navigate("/dashboard");
    } catch (err: any) {
      alert(err?.message || "Failed to submit follow-up.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Follow-Up Check-In 💙</h1>
                <p className="text-gray-600 text-sm">Help us understand how your child is doing</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                {completedQuestions} of {emojiQuestions.length} completed
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-6">
        {/* Welcome Card */}
        <Card className="mb-6 bg-gradient-to-r from-blue-100 to-purple-100 border-0">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="text-4xl mb-3">👨‍👩‍👧‍👦</div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Thank you for taking the time to share!
              </h2>
              <p className="text-gray-700">
                Your observations help us provide the best care for your child. This should take about 5 minutes to complete.
              </p>
            </div>
          </CardContent>
        </Card>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-blue-500" />
                Tell us who this is about
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="childName" className="text-sm font-medium">
                  Child&apos;s Name
                </Label>
                <Input
                  id="childName"
                  value={formData.childName}
                  onChange={(e) => updateFormData("childName", e.target.value)}
                  placeholder="Enter your child's name"
                  className="mt-1"
                  required
                  readOnly={childNameLocked}
                />
              </div>
              <div>
                <Label htmlFor="caregiverName" className="text-sm font-medium">
                  Your Name
                </Label>
                <Input
                  id="caregiverName"
                  value={formData.caregiverName}
                  onChange={(e) => updateFormData("caregiverName", e.target.value)}
                  placeholder="Enter your name"
                  className="mt-1"
                  required
                />
              </div>
              <div>
                <Label htmlFor="followUpDate" className="text-sm font-medium">
                  Today&apos;s Date
                </Label>
                <Input
                  id="followUpDate"
                  type="date"
                  value={formData.followUpDate}
                  onChange={(e) => updateFormData("followUpDate", e.target.value)}
                  className="mt-1"
                  required
                />
              </div>
            </CardContent>
          </Card>

          {/* Emoji Rating Questions */}
          <div className="space-y-6">
            {emojiQuestions.map((question, index) => (
              <Card key={question.id} className="relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-blue-200 to-purple-200 rounded-bl-full flex items-center justify-center">
                  <span className="text-2xl">
                    {getSelectedEmoji(question.id) || `${index + 1}`}
                  </span>
                </div>
                <CardHeader className="pr-20">
                  <CardTitle className="text-lg text-gray-900">{question.title}</CardTitle>
                  <CardDescription className="text-gray-600">{question.subtitle}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {question.options.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => updateFormData(question.id, option.value)}
                        className={`p-4 rounded-lg border-2 transition-all hover:scale-105 text-center ${
                          formData[question.id] === option.value
                            ? "border-blue-500 bg-blue-50 shadow-md"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="text-3xl mb-2">{option.emoji}</div>
                        <div className="font-medium text-sm text-gray-900 mb-1">{option.label}</div>
                        <div className="text-xs text-gray-600">{option.description}</div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Additional Comments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-blue-500" />
                Anything else you&apos;d like to share?
              </CardTitle>
              <CardDescription>
                Optional: Share any additional observations, concerns, or positive moments
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="generalNotes" className="text-sm font-medium">
                  General observations
                </Label>
                <Textarea
                  id="generalNotes"
                  value={formData.generalNotes}
                  onChange={(e) => updateFormData("generalNotes", e.target.value)}
                  placeholder="Share any positive changes, funny moments, or general observations about your child's hearing and communication..."
                  className="mt-1 min-h-[80px]"
                />
              </div>
              <div>
                <Label htmlFor="concerns" className="text-sm font-medium">
                  Any concerns or questions?
                </Label>
                <Textarea
                  id="concerns"
                  value={formData.concerns}
                  onChange={(e) => updateFormData("concerns", e.target.value)}
                  placeholder="Let us know if you have any worries, questions, or if you've noticed anything that concerns you..."
                  className="mt-1 min-h-[80px]"
                />
              </div>
            </CardContent>
          </Card>

          {/* Progress and Submit */}
          <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-center md:text-left">
                  <div className="flex items-center gap-2 mb-2">
                    <Heart className="h-5 w-5 text-red-500" />
                    <span className="font-medium text-gray-900">Almost done!</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Your input helps us provide the best care for your child.
                  </p>
                  {progressPercentage < 100 && (
                    <p className="text-sm text-blue-600 mt-1">Please answer all questions above to submit.</p>
                  )}
                </div>
                <Button
                  type="submit"
                  disabled={isSubmitting || progressPercentage < 100}
                  className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 px-8 py-3 text-base"
                  size="lg"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Follow-Up
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* Help Section */}
        <Card className="mt-6 bg-yellow-50 border-yellow-200">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="text-2xl">💡</div>
              <div>
                <h3 className="font-medium text-gray-900 mb-1">Need help?</h3>
                <p className="text-sm text-gray-700">
                  If you have questions about this form or need technical assistance, please call our office at{" "}
                  <strong>(555) 123-4567</strong> or email <strong>support@pediatricaudio.com</strong>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
