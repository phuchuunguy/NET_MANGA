"use client";

import { RootState } from "@/store/store";
import { CheckCircleOutlined } from "@ant-design/icons";
import { Popover } from "antd";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { prefetchChapter } from "@/lib/mangadex";
import {
  cancelHoverPrefetch,
  scheduleHoverPrefetch,
} from "@/lib/hover-prefetch";

interface ChapterItemProps {
  data: any;
  slug: string;
  viewedChapterBySlug: any[];
}

const ChapterItem = ({ data, slug, viewedChapterBySlug }: ChapterItemProps) => {
  const id = data?.chapter_api_data?.split("/").pop();
  const isViewed = viewedChapterBySlug.includes(id);
  const { width } = useSelector((state: RootState) => state.system);
  const router = useRouter();
  const href = `/dang-xem/${slug}/${id}`;

  const prefetch = () => {
    router.prefetch(href);
    void prefetchChapter(id).catch((error) => {
      console.warn("Unable to prefetch chapter:", error);
    });
  };

  const content = isViewed ? (
    <span className="text-gray-700 text-sm truncate">Đã xem</span>
  ) : null;

  return (
    <Popover content={content}>
      <Link
        prefetch={false}
        onMouseEnter={(event) =>
          scheduleHoverPrefetch(event.currentTarget, prefetch)
        }
        onMouseLeave={(event) => cancelHoverPrefetch(event.currentTarget)}
        onFocus={prefetch}
        onTouchStart={prefetch}
        className={`flex gap-2 items-center w-full rounded-md hover:bg-gray-100 p-2 
          ${
            isViewed
              ? "text-[#13c2c2] hover:text-[#13c2c2] "
              : "text-gray-900 hover:text-gray-800"
          }  
        `}
        href={href}
      >
        <span className="text-inherit flex-1">Chương {data?.chapter_name}</span>
        {viewedChapterBySlug.includes(id) && width > 576 && (
          <CheckCircleOutlined />
        )}
      </Link>
    </Popover>
  );
};

export default ChapterItem;
