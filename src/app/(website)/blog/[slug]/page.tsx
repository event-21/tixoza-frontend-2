import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { CONTAINER, CtaBand, PageShell } from "@/components/content/kit";
import { BLOG_POSTS, formatPostDate, getBlogPost } from "@/data/blog";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const post = getBlogPost((await params).slug);
  return post ? { title: `${post.title} | TixOza Blog`, description: post.excerpt } : { title: "Blog | TixOza" };
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const post = getBlogPost((await params).slug);
  if (!post) notFound();
  const more = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <PageShell>
      <article>
        <header className="bg-[linear-gradient(180deg,#FEF2F2_0%,#FFF6F6_55%,#FEFCFB_100%)] pb-8 pt-8 sm:pb-12 sm:pt-12">
          <div className={CONTAINER}>
            <div className="mx-auto max-w-[760px]">
              <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent hover:underline">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to Blog
              </Link>
              <span className="mt-6 block text-[11px] font-bold uppercase tracking-[0.16em] text-brand-accent">{post.category}</span>
              <h1 className="mt-2 text-[30px] font-bold leading-[38px] tracking-[-0.02em] text-[#171513] sm:text-[42px] sm:leading-[52px]">{post.title}</h1>
              <p className="mt-3 text-[16px] leading-[27px] text-[#6C6C6C]">{post.excerpt}</p>
              <p className="mt-4 flex items-center gap-2 text-[13px] text-[#6C6C6C]">
                <time dateTime={post.date}>{formatPostDate(post.date)}</time>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" aria-hidden="true" />
                  {post.readMinutes} min read
                </span>
              </p>
            </div>
          </div>
        </header>

        <div className={`${CONTAINER} pb-14 sm:pb-[72px]`}>
          <div
            className="mx-auto aspect-[21/8] max-w-[960px] rounded-[24px]"
            style={{ background: `linear-gradient(135deg, ${post.cover[0]} 0%, ${post.cover[1]} 100%)` }}
            aria-hidden="true"
          />
          <div className="mx-auto mt-8 max-w-[760px] space-y-4 text-[16px] leading-[28px] text-[#3F3437] sm:mt-10">
            {post.body.map((block, i) =>
              "h" in block ? (
                <h2 key={i} className="pt-4 text-[21px] font-bold leading-8 text-[#171513] sm:text-[23px]">
                  {block.h}
                </h2>
              ) : "p" in block ? (
                <p key={i}>{block.p}</p>
              ) : (
                <ul key={i} className="space-y-2 rounded-2xl bg-[#FFF5F7] p-5 sm:p-6">
                  {block.list.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span className="mt-[11px] size-1.5 shrink-0 rounded-full bg-brand-accent" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ),
            )}
          </div>
        </div>
      </article>

      <section className={`${CONTAINER} pb-14 sm:pb-[72px]`} aria-labelledby="more-title">
        <h2 id="more-title" className="text-[22px] font-bold leading-8 text-[#171513] sm:text-[26px]">
          More from the blog
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="group rounded-[20px] border border-[#F4ECEE] bg-white p-5 transition hover:border-[#F3C9D2]">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-accent">{p.category}</span>
              <h3 className="mt-2 text-[17px] font-semibold leading-6 text-[#171513] group-hover:text-brand-accent">{p.title}</h3>
              <p className="mt-2 text-[14px] leading-6 text-[#6C6C6C]">{p.excerpt}</p>
            </Link>
          ))}
        </div>
      </section>

      <CtaBand title="Find your next night out" text="Concerts, comedy, sports and more, happening near you." primary={{ href: "/events", label: "Explore Events" }} />
    </PageShell>
  );
}
