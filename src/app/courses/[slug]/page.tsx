import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { WaitlistModal } from "@/components/waitlist-modal";
import { CourseGallery } from "@/components/course-gallery";
import { MetaViewContent } from "@/components/meta-view-content";
import { getCourseBySlug, getCourses } from "@/lib/data/courses";
import { getTestimonialsForCourse } from "@/lib/data/testimonials";
import { cohortEnded, courseImageSrc, effectivePrice, formatDuration, primarySchedule } from "@/lib/course-utils";
import { getWebsiteSettings } from "@/lib/data/settings";
import { formatDate, formatMoney } from "@/lib/utils";
import { getLang, getDict } from "@/lib/i18n/get-lang";
import { interpolate } from "@/lib/i18n/dictionaries";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const courses = await getCourses();
  return courses.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug, await getLang());
  if (!course) return { title: "Course not found" };
  return {
    title: course.title,
    description: course.short_description,
    alternates: { canonical: `/courses/${course.slug}` },
    openGraph: {
      title: course.title,
      description: course.short_description,
      type: "website",
      images: course.image_url ? [course.image_url] : ["/images/logo.png"],
    },
  };
}

const LEVEL_KEY: Record<string, "beginner" | "intermediate" | "advanced"> = {
  Beginner: "beginner",
  Intermediate: "intermediate",
  Advanced: "advanced",
};

export default async function CourseDetailPage({ params }: Props) {
  const { slug } = await params;
  const lang = await getLang();
  const [resolvedCourse, settings] = await Promise.all([getCourseBySlug(slug, lang), getWebsiteSettings(lang)]);
  if (!resolvedCourse) notFound();
  const course = resolvedCourse;
  const dict = getDict(lang);
  const feedback = await getTestimonialsForCourse(course.id, lang);

  const image = courseImageSrc(course);
  const schedule = primarySchedule(course);
  const { price, original, percentOff } = effectivePrice(course.price, schedule);
  const levelKey = LEVEL_KEY[course.level];
  const levelLabel = levelKey ? dict.coursesPage[levelKey] : course.level;

  const courseJsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.short_description,
    provider: {
      "@type": "Organization",
      name: "Reemora",
      sameAs: process.env.NEXT_PUBLIC_SITE_URL || "https://reemora.app",
    },
    ...(schedule && {
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Onsite",
        startDate: schedule.start_date ?? undefined,
        endDate: schedule.end_date ?? undefined,
      },
    }),
    offers: {
      "@type": "Offer",
      price,
      priceCurrency: course.currency,
      availability: schedule && schedule.seats_available > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    },
  };

  const durationText = formatDuration(course.duration_days ?? 0, course.duration_hours ?? 0, {
    day: dict.courseCard.day,
    days: dict.courseCard.days,
    hour: dict.courseCard.hour,
    hours: dict.courseCard.hours,
    tba: dict.courseCard.tba,
  });
  const sidebarRows: [string, string][] = [
    [dict.courseDetail.instructor, course.instructor?.full_name ?? dict.courseDetail.defaultInstructor],
    [dict.courseDetail.duration, durationText],
    [dict.courseDetail.startDate, formatDate(schedule?.start_date, lang)],
    [dict.courseDetail.endDate, formatDate(schedule?.end_date, lang)],
    [dict.courseDetail.sessions, schedule?.session_days ?? dict.courseDetail.tba],
    [dict.courseDetail.time, schedule?.session_time ?? dict.courseDetail.tba],
    ...(schedule?.location ? ([[dict.courseDetail.location, schedule.location]] as [string, string][]) : []),
    [
      dict.courseDetail.seatsLeft,
      schedule
        ? interpolate(dict.courseDetail.seatsLeftValue, { available: schedule.seats_available, total: schedule.seats_total })
        : dict.courseDetail.tba,
    ],
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd) }}
      />
      <MetaViewContent courseId={course.id} courseTitle={course.title} price={price} currency={course.currency} />
      <SiteHeader />
      <main className="pb-20 pt-[130px]">
        <div className="mx-auto max-w-[1180px] px-6">
          <Link href="/courses" className="-my-2.5 mb-2.5 inline-flex min-h-[40px] items-center gap-1.5 py-2.5 text-sm font-semibold text-blue-600 hover:underline">
            <ArrowLeft size={15} className="rtl:rotate-180" aria-hidden="true" /> {dict.courseDetail.back}
          </Link>
          <div className="grid grid-cols-1 items-start gap-11 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <CourseGallery
                images={[image, ...(course.gallery_images ?? []).filter((g) => g && g !== image)]}
                alt={course.title}
                badge={original != null ? interpolate(dict.courseCard.percentOff, { percent: percentOff }) : null}
              />
              <span className="mb-3 inline-flex rounded-full bg-blue-100 px-3.5 py-1.5 text-[13px] font-bold uppercase tracking-wider text-blue-600">
                {course.category?.name ?? dict.courseDetail.categoryFallback} · {levelLabel}
              </span>
              <h1 className="mb-4 text-[32px] font-bold sm:text-[38px]">{course.title}</h1>
              <p className="mb-8.5 max-w-[68ch] text-[16.5px] leading-relaxed text-ink-soft">{course.description}</p>

              <h2 className="mb-3.5 text-lg font-bold">{dict.courseDetail.whatYoullLearn}</h2>
              <ul className="mb-5">
                {course.curriculum.map((item, i) => (
                  <li key={item} className="flex items-center gap-3 border-b border-border-c py-3 text-[14.5px] last:border-none">
                    <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600">
                      {i + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              {feedback.length > 0 && (
                <div className="mt-8.5">
                  <h2 className="mb-3.5 text-lg font-bold">{dict.courseDetail.studentFeedback}</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {feedback.map((t) => (
                      <div key={t.id} className="rounded-xl border border-border-c bg-surface-alt p-5">
                        {t.rating && (
                          <div className="mb-2 flex gap-0.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                size={14}
                                className={n <= t.rating! ? "fill-amber-400 text-amber-400" : "fill-transparent text-border-c"}
                              />
                            ))}
                          </div>
                        )}
                        <p className="mb-2 text-sm italic text-ink-soft">&ldquo;{t.quote}&rdquo;</p>
                        <p className="text-[13px] font-semibold">
                          {t.student_name}
                          {t.role_company ? ` — ${t.role_company}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="sticky top-[100px] rounded-[22px] border border-border-c bg-surface p-7.5">
              <div className={course.installments_enabled ? "mb-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1" : "mb-4.5 flex flex-wrap items-baseline gap-x-3 gap-y-1"}>
                <h2 className="text-2xl font-bold" dir="ltr">{formatMoney(price, course.currency)}</h2>
                {original != null && (
                  <>
                    <span className="text-base font-semibold text-ink-soft line-through" dir="ltr">{formatMoney(original, course.currency)}</span>
                    <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      {interpolate(dict.courseCard.percentOff, { percent: percentOff })}
                    </span>
                  </>
                )}
              </div>
              {course.installments_enabled && (
                <p className="mb-4.5 inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-600">{dict.courseDetail.installmentsAvailable}</p>
              )}
              {sidebarRows.map(([label, value]) => (
                <div key={label} className="flex justify-between border-b border-border-c py-3 text-sm last:border-none">
                  <span className="text-ink-soft">{label}</span>
                  <span className="font-bold text-foreground">{value}</span>
                </div>
              ))}
              {!course.registration_open ? (
                <div
                  role="note"
                  className="mt-5.5 rounded-xl border border-border-c bg-surface-alt px-4 py-3.5 text-center text-sm font-semibold text-ink-soft"
                >
                  {dict.courseDetail.registrationLocked}
                  <p className="mt-1 text-xs font-normal text-ink-soft">{dict.courseDetail.registrationLockedHint}</p>
                </div>
              ) : cohortEnded(schedule) ? (
                <div
                  role="note"
                  className="mt-5.5 rounded-xl border border-border-c bg-surface-alt px-4 py-3.5 text-center text-sm font-semibold text-ink-soft"
                >
                  {dict.courseDetail.cohortEnded}
                  <p className="mt-1 text-xs font-normal text-ink-soft">{dict.courseDetail.cohortEndedHint}</p>
                </div>
              ) : schedule && schedule.seats_available > 0 ? (
                <Link
                  href={`/register/${course.slug}`}
                  className="mt-5.5 block w-full rounded-full border-2 border-transparent bg-blue-500 py-3.5 text-center text-[15px] font-semibold text-white transition hover:bg-navy-800"
                >
                  {dict.courseDetail.register}
                </Link>
              ) : (
                <WaitlistModal courseId={course.id} courseScheduleId={schedule?.id ?? null} courseTitle={course.title} />
              )}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
