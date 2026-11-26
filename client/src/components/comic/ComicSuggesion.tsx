"use client";

import { formatDate } from "@/lib/utils";
import { RootState } from "@/store/store";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { prefetchManga } from "@/lib/mangadex";
import {
  cancelHoverPrefetch,
  scheduleHoverPrefetch,
} from "@/lib/hover-prefetch";
import EmptyData from "../common/EmptyData";
import { FireOutlined } from "@ant-design/icons";
import { Divider } from "antd";

const ComicSuggesion = ({ title }: { title: string }) => {
  const { items } = useSelector((state: RootState) => state.comic.comicDetail);
  const router = useRouter();

  const prefetchDetail = (slug?: string) => {
    if (!slug) return;
    const href = `/thong-tin-truyen/${slug}`;
    router.prefetch(href);
    void prefetchManga(slug).catch((error) => {
      console.warn("Unable to prefetch manga details:", error);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <Divider style={{ marginTop: 0 }} orientation="center">
        <FireOutlined className="mr-2" />
        {title}
      </Divider>

      {items?.length === 0 && <EmptyData description="Gợi ý đang lỗi" />}

      <div className="flex flex-col gap-4">
        {items.slice(0, 12)?.map((item: any, index: number) => (
          <Link
            prefetch={false}
            href={`/thong-tin-truyen/${item?.slug}`}
            onMouseEnter={(event) =>
              scheduleHoverPrefetch(event.currentTarget, () =>
                prefetchDetail(item?.slug)
              )
            }
            onMouseLeave={(event) => cancelHoverPrefetch(event.currentTarget)}
            onFocus={() => prefetchDetail(item?.slug)}
            onTouchStart={() => prefetchDetail(item?.slug)}
            key={index}
            className="flex gap-2 group"
          >
            <figure className="w-24 h-32 rounded-md overflow-hidden border border-gray-200">
              <img
                onError={({ currentTarget }) => {
                  currentTarget.onerror = null;
                  currentTarget.src = "/error-img.png";
                }}
                className="w-full h-full object-cover"
                src={item?.thumb_url ?? "/images/error-img.png"}
                alt={item?.name}
              />
            </figure>
            <div className="flex flex-col gap-1 flex-1">
              <span>{item?.name ?? "Không xác định"}</span>
              <span className="text-xs">
                {item?.chaptersLatest?.[0]?.chapter_name
                  ? `Chương mới nhất ${item?.chaptersLatest?.[0]?.chapter_name}`
                  : item?.status === "completed" ? "Đã hoàn thành" : "Đang phát hành"}
              </span>
              <span className="text-slate-500 text-xs">
                Cập nhật {formatDate(item?.updatedAt ?? "lỗi")}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default ComicSuggesion;
