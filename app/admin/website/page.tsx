"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FaImages,
  FaStar,
  FaPlus,
  FaEdit,
  FaTrash,
  FaUpload,
  FaUndo,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
  FaExternalLinkAlt,
  FaQuoteLeft,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  INITIAL_SITE_MEDIA,
  deleteReview,
  getReviews,
  getSiteMedia,
  resetSiteMediaSlot,
  saveReview,
  toggleReviewVisibility,
  updateSiteMediaSlot,
} from "@/lib/adminStore";
import { SiteMediaConfig, SiteMediaSlot, SiteReview } from "@/lib/types";
import { compressImageFile } from "@/lib/imageUpload";

interface MediaSlotMeta {
  slot: SiteMediaSlot;
  title: string;
  location: string;
  recommendedSize: string;
}

const MEDIA_SLOTS: MediaSlotMeta[] = [
  {
    slot: "heroImage",
    title: "Homepage Hero Image",
    location: "Home Page (Top Right Frame)",
    recommendedSize: "1200 × 800 px",
  },
  {
    slot: "winnersImage",
    title: "Champions / Medal Ceremony",
    location: "Home Hall of Fame & Achievements Page",
    recommendedSize: "1200 × 800 px",
  },
  {
    slot: "resultsBannerImage",
    title: "Grading Results Banner",
    location: "Public /results Top Header",
    recommendedSize: "1600 × 500 px",
  },
  {
    slot: "achievementsBannerImage",
    title: "Achievements Page Banner",
    location: "Public /achievements Top Header",
    recommendedSize: "1600 × 500 px",
  },
  {
    slot: "aboutChiefImage",
    title: "Chief Instructor Photo",
    location: "About Page — Shihan S C Herath",
    recommendedSize: "800 × 1000 px",
  },
  {
    slot: "aboutAssistantImage",
    title: "Assistant Chief Instructor Photo",
    location: "About Page — Sensei Thilini",
    recommendedSize: "800 × 1000 px",
  },
];

export default function AdminWebsiteContentPage() {
  const [activeTab, setActiveTab] = useState<"images" | "reviews">("images");
  const [media, setMedia] = useState<SiteMediaConfig>(INITIAL_SITE_MEDIA);
  const [urlDrafts, setUrlDrafts] = useState<Record<SiteMediaSlot, string>>(
    INITIAL_SITE_MEDIA
  );
  const [reviews, setReviews] = useState<SiteReview[]>([]);
  const [notice, setNotice] = useState<string>("");
  const [uploadingSlot, setUploadingSlot] = useState<string>("");

  // Review Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [reviewForm, setReviewForm] = useState<SiteReview>({
    id: "",
    name: "",
    role: "Parent of Student",
    text: "",
    rating: 5,
    image: "https://i.pravatar.cc/150?u=student",
    is_visible: true,
  });

  useEffect(() => {
    const loadedMedia = getSiteMedia();
    setMedia(loadedMedia);
    setUrlDrafts(loadedMedia);
    setReviews(getReviews());
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
  };

  // --- Website Images Handlers ---
  const handleMediaFileUpload = async (
    slot: SiteMediaSlot,
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadingSlot(slot);
    try {
      const compressed = await compressImageFile(file, 1200, 0.8);
      const updated = updateSiteMediaSlot(slot, compressed);
      setMedia(updated);
      setUrlDrafts((prev) => ({ ...prev, [slot]: compressed }));
      flashNotice("Website image updated successfully!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to upload image.");
    } finally {
      setUploadingSlot("");
    }
  };

  const handleSaveMediaUrl = (slot: SiteMediaSlot) => {
    const url = urlDrafts[slot]?.trim();
    if (!url) return;
    const updated = updateSiteMediaSlot(slot, url);
    setMedia(updated);
    flashNotice("Image URL saved and applied to the website!");
  };

  const handleResetMedia = (slot: SiteMediaSlot) => {
    const updated = resetSiteMediaSlot(slot);
    setMedia(updated);
    setUrlDrafts((prev) => ({ ...prev, [slot]: updated[slot] }));
    flashNotice("Image reset to default.");
  };

  // --- Reviews Handlers ---
  const openAddReview = () => {
    setEditingReviewId(null);
    setReviewForm({
      id: `rev-${Date.now()}`,
      name: "",
      role: "Parent of Student",
      text: "",
      rating: 5,
      image: `https://i.pravatar.cc/150?u=${Date.now()}`,
      is_visible: true,
    });
    setReviewModalOpen(true);
  };

  const openEditReview = (review: SiteReview) => {
    setEditingReviewId(review.id);
    setReviewForm({ ...review });
    setReviewModalOpen(true);
  };

  const handleReviewAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 256, 0.82);
      setReviewForm((prev) => ({ ...prev, image: compressed }));
    } catch {
      alert("Could not process avatar image.");
    }
  };

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: SiteReview = {
      ...reviewForm,
      name: reviewForm.name.trim(),
      role: reviewForm.role.trim() || "Student",
      text: reviewForm.text.trim(),
      image: reviewForm.image.trim() || "https://i.pravatar.cc/150?u=karate",
    };
    const updated = saveReview(payload);
    setReviews(updated);
    setReviewModalOpen(false);
    flashNotice(
      editingReviewId ? "Review updated on homepage!" : "New review published to homepage!"
    );
  };

  const handleDeleteReview = (review: SiteReview) => {
    if (confirm(`Delete review by "${review.name}"?`)) {
      setReviews(deleteReview(review.id));
    }
  };

  const handleToggleVisibility = (id: string) => {
    setReviews(toggleReviewVisibility(id));
  };

  const visibleReviewsCount = reviews.filter((r) => r.is_visible).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-gray-200/70 shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-950 tracking-tight">
            Website Images &amp; Reviews
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Update public website photos and manage parent &amp; student testimonials directly from Admin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-2 bg-[#f4f6f8] hover:bg-gray-200/80 text-zinc-700 px-4 py-2.5 rounded-full text-xs font-semibold transition-colors"
          >
            View Live Site <FaExternalLinkAlt className="text-[10px]" />
          </Link>
          {activeTab === "reviews" && (
            <button
              onClick={openAddReview}
              className="inline-flex items-center gap-2 bg-dojo-green hover:bg-[#048436] text-white px-5 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <FaPlus className="text-[10px]" /> Add Review
            </button>
          )}
        </div>
      </div>

      {/* Success Banner */}
      {notice && (
        <div className="flex items-center justify-between gap-3 bg-[#e3f7ea] border border-[#b9e8ca] text-[#047a32] px-5 py-3 rounded-2xl text-xs font-semibold">
          <span className="flex items-center gap-2">
            <FaCheckCircle /> {notice}
          </span>
          <button
            onClick={() => setNotice("")}
            className="hover:text-zinc-950 cursor-pointer"
          >
            <IoMdClose className="text-base" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex bg-white p-1.5 rounded-full border border-gray-200/80 shadow-xs gap-1">
        <button
          onClick={() => setActiveTab("images")}
          className={`px-5 py-2 rounded-full text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "images"
              ? "bg-[#101311] text-white"
              : "text-zinc-500 hover:text-zinc-950"
          }`}
        >
          <FaImages /> Website Images ({MEDIA_SLOTS.length})
        </button>
        <button
          onClick={() => setActiveTab("reviews")}
          className={`px-5 py-2 rounded-full text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "reviews"
              ? "bg-[#101311] text-white"
              : "text-zinc-500 hover:text-zinc-950"
          }`}
        >
          <FaStar className="text-amber-400" /> Reviews ({visibleReviewsCount}/{reviews.length})
        </button>
      </div>

      {/* ========================================== */}
      {/* TAB 1: WEBSITE IMAGES MANAGER              */}
      {/* ========================================== */}
      {activeTab === "images" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {MEDIA_SLOTS.map(({ slot, title, location, recommendedSize }) => {
            const currentSrc = media[slot];
            const isCustom = currentSrc !== INITIAL_SITE_MEDIA[slot];
            const isUploading = uploadingSlot === slot;

            return (
              <div
                key={slot}
                className="bg-white rounded-3xl border border-gray-200/70 shadow-xs overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Preview Box */}
                  <div className="relative h-48 bg-zinc-950 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentSrc}
                      alt={title}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-3 right-3 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full shadow ${
                        isCustom
                          ? "bg-dojo-green text-white"
                          : "bg-black/70 text-white"
                      }`}
                    >
                      {isCustom ? "Custom" : "Default"}
                    </span>
                  </div>

                  {/* Meta */}
                  <div className="p-5 space-y-3">
                    <div>
                      <h2 className="text-sm font-semibold text-zinc-950">
                        {title}
                      </h2>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {location} • {recommendedSize}
                      </p>
                    </div>

                    {/* Upload + Reset Row */}
                    <div className="flex gap-2">
                      <label className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#101311] hover:bg-black text-white px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors">
                        <FaUpload className="text-[10px] text-dojo-green" />
                        <span>{isUploading ? "Uploading..." : "Upload Photo"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploading}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            void handleMediaFileUpload(slot, f);
                          }}
                          className="hidden"
                        />
                      </label>

                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => handleResetMedia(slot)}
                          title="Reset to default image"
                          className="px-3 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-zinc-600 text-xs font-semibold cursor-pointer transition-colors"
                        >
                          <FaUndo className="text-[11px]" />
                        </button>
                      )}
                    </div>

                    {/* Paste URL */}
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={
                          urlDrafts[slot]?.startsWith("data:")
                            ? ""
                            : urlDrafts[slot] || ""
                        }
                        onChange={(e) =>
                          setUrlDrafts((prev) => ({
                            ...prev,
                            [slot]: e.target.value,
                          }))
                        }
                        placeholder="Or paste image URL (/img.jpg or https://...)"
                        className="flex-1 px-3 py-2 bg-[#f4f6f8] border border-gray-200 rounded-xl text-[11px] text-zinc-800 outline-none focus:border-dojo-green"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveMediaUrl(slot)}
                        className="px-3 py-2 rounded-xl bg-[#e3f7ea] hover:bg-dojo-green text-[#047a32] hover:text-white text-[11px] font-semibold cursor-pointer transition-colors"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 2: REVIEWS & TESTIMONIALS MANAGER      */}
      {/* ========================================== */}
      {activeTab === "reviews" && (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-200/70 p-14 text-center text-sm text-zinc-400">
              No reviews added yet. Click &ldquo;Add Review&rdquo; to publish your first testimonial.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className={`bg-white rounded-3xl border p-6 shadow-xs flex flex-col justify-between gap-4 transition-opacity ${
                    review.is_visible
                      ? "border-gray-200/70"
                      : "border-dashed border-gray-300 opacity-65"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={review.image}
                          alt={review.name}
                          className="w-12 h-12 rounded-2xl object-cover border border-gray-200 shrink-0"
                        />
                        <div>
                          <h3 className="text-sm font-semibold text-zinc-950">
                            {review.name}
                          </h3>
                          <p className="text-[11px] text-zinc-400">
                            {review.role}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 text-amber-400 text-xs shrink-0">
                        {Array.from({ length: 5 }, (_, i) => (
                          <FaStar
                            key={i}
                            className={
                              i < review.rating
                                ? "text-amber-400"
                                : "text-gray-200"
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-zinc-600 italic leading-relaxed relative pl-5">
                      <FaQuoteLeft className="absolute left-0 top-1 text-dojo-green/30 text-xs" />
                      &ldquo;{review.text}&rdquo;
                    </p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleToggleVisibility(review.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                        review.is_visible
                          ? "bg-[#e3f7ea] text-[#047a32]"
                          : "bg-gray-100 text-zinc-500"
                      }`}
                    >
                      {review.is_visible ? (
                        <>
                          <FaEye /> Visible on Site
                        </>
                      ) : (
                        <>
                          <FaEyeSlash /> Hidden
                        </>
                      )}
                    </button>

                    <div className="flex gap-1.5">
                      <button
                        onClick={() => openEditReview(review)}
                        className="p-2 rounded-xl bg-gray-100 hover:bg-zinc-900 text-zinc-700 hover:text-white transition-colors cursor-pointer"
                        title="Edit Review"
                      >
                        <FaEdit className="text-xs" />
                      </button>
                      <button
                        onClick={() => handleDeleteReview(review)}
                        className="p-2 rounded-xl bg-red-50 hover:bg-dojo-red text-dojo-red hover:text-white transition-colors cursor-pointer"
                        title="Delete Review"
                      >
                        <FaTrash className="text-xs" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* ADD / EDIT REVIEW MODAL                    */}
      {/* ========================================== */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#101311] text-white p-5 flex justify-between items-center shrink-0">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <FaStar className="text-amber-400" />
                {editingReviewId ? "Edit Review" : "Add Website Review"}
              </h2>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-lg" />
              </button>
            </div>

            <form
              onSubmit={handleSaveReview}
              className="p-6 space-y-4 overflow-y-auto text-sm"
            >
              {/* Reviewer Avatar Preview & Upload */}
              <div className="flex items-center gap-4 bg-[#f4f6f8] p-3.5 rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={reviewForm.image}
                  alt="Reviewer preview"
                  className="w-14 h-14 rounded-2xl object-cover border border-gray-200 shrink-0"
                />
                <div className="flex-1 space-y-2">
                  <label className="inline-flex items-center gap-1.5 bg-[#101311] hover:bg-black text-white px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer">
                    <FaUpload className="text-[10px] text-dojo-green" /> Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        void handleReviewAvatarUpload(f);
                      }}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={
                      reviewForm.image.startsWith("data:") ? "" : reviewForm.image
                    }
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, image: e.target.value })
                    }
                    placeholder="Or paste avatar image URL..."
                    className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-dojo-green"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Reviewer Name *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Kasun Perera"
                    value={reviewForm.name}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, name: e.target.value })
                    }
                    className="w-full p-2.5 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Role / Label *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Parent of Student"
                    value={reviewForm.role}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, role: e.target.value })
                    }
                    className="w-full p-2.5 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                  />
                </div>
              </div>

              {/* Interactive Star Rating */}
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1.5">
                  Rating ({reviewForm.rating} / 5)
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setReviewForm({ ...reviewForm, rating: star })
                      }
                      className="text-xl cursor-pointer transition-transform hover:scale-110"
                    >
                      <FaStar
                        className={
                          star <= reviewForm.rating
                            ? "text-amber-400"
                            : "text-gray-200"
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Review Text *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Write the student or parent testimonial..."
                  value={reviewForm.text}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, text: e.target.value })
                  }
                  className="w-full p-3 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 bg-[#f4f6f8] rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={reviewForm.is_visible}
                  onChange={(e) =>
                    setReviewForm({
                      ...reviewForm,
                      is_visible: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-dojo-green"
                />
                <span className="text-xs font-semibold text-zinc-700">
                  Show this review publicly on Homepage
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-dojo-green hover:bg-[#048436] cursor-pointer"
                >
                  {editingReviewId ? "Save Changes" : "Publish Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
