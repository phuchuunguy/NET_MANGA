"use client";

import EmptyData from "@/components/common/EmptyData";
import Layout from "@/components/layout/Layout";
import SessionImage from "@/components/pages/read-comic/SessionImages";
import SesstionControls from "@/components/pages/read-comic/SesstionControls";
import SkeletonReadPage from "@/components/skeleton/SkeletonReadPage";
import {
  fetchComicChapters,
  fetchComicSummary,
  fetchImageComic,
} from "@/store/asyncThunk/comicAsyncThunk";
import { AppDispatch, RootState } from "@/store/store";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { saveComic } from "@/store/asyncThunk/userAsyncThunk";
import { useSession } from "next-auth/react";
import { Breadcrumb } from "antd";
import useLocalStorage from "@/hooks/useLocalStorage";

const ReadComic = () => {
  const params = useParams();
  const dispatch: AppDispatch = useDispatch();
  const { getLocalStorage, setLocalStorage } = useLocalStorage();
  const { item, loading } = useSelector(
    (state: RootState) => state.comic.imagesComic
  );
  const { savingHistory } = useSelector((state: RootState) => state.system);
  const { data: session }: any = useSession();
  const { items, loading: infoLoading } = useSelector(
    (state: RootState) => state.comic.comicInfo
  );
  const { width } = useSelector((state: RootState) => state.system);
  const breadCrumb = [
    { title: <Link href="/">Trang chủ</Link> },
    { title: "Đang xem truyện" },
    { title: items?.name ?? "Không xác định" },
    { title: `Chương ${item?.chapter_name ?? "Không xác định"}` },
  ];

  useEffect(() => {
    const handleInit = async () => {
      const summaryPromise = dispatch(
        fetchComicSummary({ slug: params?.slug as string })
      );
      const imagesPromise = dispatch(
        fetchImageComic({ id: params?.id as string })
      );

      void summaryPromise.then((result) => {
        if (result.meta.requestStatus === "fulfilled") {
          void dispatch(fetchComicChapters({ slug: params?.slug as string }));
        }
      });

      const [resInfo, resImages] = await Promise.all([
        summaryPromise,
        imagesPromise,
      ]);
      const infoPayload = resInfo.payload as
        | { status?: string; data?: { item?: any } }
        | undefined;
      const imagesPayload = resImages.payload as
        | { status?: string; data?: { item?: any } }
        | undefined;

      if (
        resInfo.meta.requestStatus === "fulfilled" &&
        infoPayload?.status === "success" &&
        resImages.meta.requestStatus === "fulfilled" &&
        imagesPayload?.status === "success" &&
        savingHistory
      ) {
        const dataComicInfo = infoPayload.data?.item;
        const dataChapterComic = imagesPayload.data?.item;

        const { slug, name, thumb_url } = dataComicInfo;
        const { chapter_name, id } = dataChapterComic;

        if (
          slug &&
          name &&
          thumb_url &&
          chapter_name &&
          id &&
          session?.user?.id
        ) {
          dispatch(
            saveComic({
              userId: session?.user?.id as string,
              dataComic: {
                id,
                chapter_name: chapter_name,
                name: name,
                slug: slug,
                thumb_url: thumb_url,
                is_deleted: false,
                createdAt: new Date().toISOString(),
              },
              type: "VIEWED_COMIC",
              username: session?.user?.username,
              avatar: session?.user?.avatar,
            })
          );
        }
      }
    };

    handleInit();
    handleMarkAsViewed();
  }, [params?.slug, params?.id]);

  const handleMarkAsViewed = () => {
    const id = params.id;
    const viewedChapters = getLocalStorage("viewedChapters", {});
    const viewedChaptersBySlug = viewedChapters[params.slug as string] || [];

    if (!viewedChaptersBySlug.includes(id)) {
      const data = {
        ...viewedChapters,
        [params.slug as string]: [...viewedChaptersBySlug, id],
      };

      setLocalStorage("viewedChapters", data);
    }
  };

  if (loading || infoLoading) {
    return <SkeletonReadPage width={width} />;
  }

  if (!item || !items || items.id !== params?.slug) {
    return <EmptyData description="Chương hiện tại đang xem chưa có dữ liệu!" />;
  }

  return (
    <Layout>
      <div className="flex flex-col gap-2">
        <Breadcrumb items={breadCrumb} />
        <SesstionControls dataInfoComic={items} dataChapterComic={item} />
        <SessionImage item={item} />
        {width < 1024 && (
          <SesstionControls dataInfoComic={items} dataChapterComic={item} />
        )}
      </div>
    </Layout>
  );
};

export default ReadComic;
