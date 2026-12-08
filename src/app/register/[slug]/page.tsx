import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getCourseBySlug, getCourses } from "@/lib/data/courses";
import { cohortEnded, primarySchedule } from "@/lib/course-utils";
import { getWebsiteSettings } from "@/lib/data/settings";
import { RegisterForm } from "@/components/register-form";
import { getLang, getDict } from "@/lib/i18n/get-lang";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const courses = await getCourses();
  return courses.map((c) => ({ slug: c.slug }));
}

export const metadata: Metadata = {
  title: "Register",
  description: "Reserve your seat and complete secure payment via UPayments.",
  robots: { index: false, follow: true },
};

export default async function RegisterPage({ params }: Props) {
  const { slug } = await params;
  const lang = await getLang();
  const [course, settings] = await Promise.all([getCourseBySlug(slug, lang), getWebsiteSettings(lang)]);
  if (!course) notFound();
  const schedule = primarySchedule(course);
  if (!schedule) notFound();
  const dict = getDict(lang);
  const ended = cohortEnded(schedule);
  const closed = !course.registration_open || ended;

  return (
    <>
      <SiteHeader />
      <main className="pb-20 pt-[130px]">
        <div className="mx-auto max-w-[1180px] px-6">
          <Link
            href={closed ? `/courses/${course.slug}` : "/courses"}
            className="-my-2.5 mb-2.5 inline-flex min-h-[40px] items-center gap-1.5 py-2.5 text-sm font-semibold text-blue-600 hover:underline"
          >
            <ArrowLeft size={15} className="rtl:rotate-180" aria-hidden="true" /> {closed ? dict.registerPage.lockedBack : dict.registerPage.back}
          </Link>
          {closed ? (
            <div className="mx-auto max-w-xl rounded-[22px] border border-border-c bg-surface p-7.5 text-center">
              <h1 className="mb-3 text-[24px] font-bold sm:text-3xl">{ended ? dict.registerPage.endedTitle : dict.registerPage.lockedTitle}</h1>
              <p className="text-ink-soft">{ended ? dict.registerPage.endedBody : dict.registerPage.lockedBody}</p>
            </div>
          ) : (
            <>
              <div className="mb-10 max-w-xl">
                <span className="mb-4.5 inline-flex rounded-full bg-blue-100 px-3.5 py-1.5 text-[13px] font-bold uppercase tracking-wider text-blue-600">{dict.registerPage.eyebrow}</span>
                <h1 className="mb-3 text-[28px] font-bold sm:text-4xl">{dict.registerPage.title}</h1>
                <p className="text-ink-soft">{dict.registerPage.subtitle}</p>
              </div>
              <Suspense fallback={null}>
                <RegisterForm course={course} schedule={schedule} paymentMode={settings.payment_mode} />
              </Suspense>
            </>
          )}
        </div>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
