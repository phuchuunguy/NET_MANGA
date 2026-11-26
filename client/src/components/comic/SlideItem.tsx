import { EyeOutlined } from "@ant-design/icons";
import { Button, Typography } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { prefetchChapter, prefetchManga } from "@/lib/mangadex";
import {
  cancelHoverPrefetch,
  scheduleHoverPrefetch,
} from "@/lib/hover-prefetch";

const SlideItem = ({ slide }: any) => {
  const router = useRouter();
  const detailHref = `/thong-tin-truyen/${slide?.slug}`;
  const chapterId =
    slide?.chaptersLatest?.[0]?.chapter_api_data?.split("/").pop();
  const readHref = `/dang-xem/${slide?.slug}/${chapterId}`;

  const prefetchDetail = () => {
    router.prefetch(detailHref);
    if (slide?.slug) {
      void prefetchManga(slide.slug).catch((error) => {
        console.warn("Unable to prefetch manga details:", error);
      });
    }
  };

  const prefetchRead = () => {
    if (!chapterId) return prefetchDetail();
    router.prefetch(readHref);
    void Promise.all([
      prefetchManga(slide?.slug),
      prefetchChapter(chapterId),
    ]).catch((error) => {
      console.warn("Unable to prefetch chapter:", error);
    });
  };

  return (
    <div className="relative h-[360px] group">
      <Link
        prefetch={false}
        href={detailHref}
        onMouseEnter={(event) =>
          scheduleHoverPrefetch(event.currentTarget, prefetchDetail)
        }
        onMouseLeave={(event) => cancelHoverPrefetch(event.currentTarget)}
        onFocus={prefetchDetail}
        onTouchStart={prefetchDetail}
        className="relative"
      >
        <img
          onError={({ currentTarget }) => {
            currentTarget.onerror = null;
            currentTarget.src = "/images/error-img.png";
          }}
          loading="lazy"
          src={slide?.thumb_url ?? "/images/error-img.png"}
          alt={slide?.slug ?? "Không xác định"}
        />
      </Link>
      <div className="absolute lg:top-[100%] top-[77%] flex flex-col justify-center left-[12px] right-[12px] lg:opacity-0 lg:group-hover:opacity-100 rounded-xl transition-all lg:group-hover:top-[77%]">
        <Typography.Text className="font-bold block mb-2 truncate text-gray-50 transition-all">
          {slide?.name ?? "Không xác định"}
        </Typography.Text>
        {slide?.chaptersLatest?.[0]?.chapter_api_data && (
          <Link
            prefetch={false}
            href={readHref}
            onMouseEnter={(event) =>
              scheduleHoverPrefetch(event.currentTarget, prefetchRead)
            }
            onMouseLeave={(event) => cancelHoverPrefetch(event.currentTarget)}
            onFocus={prefetchRead}
            onTouchStart={prefetchRead}
            className="w-full"
          >
            <Button
              className="w-full"
              type="link"
              color="cyan"
              variant="solid"
              icon={<EyeOutlined />}
            >
              Đọc ngay
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
};

export default SlideItem;
