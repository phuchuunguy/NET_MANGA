import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import { Button, Select, Typography } from "antd";
import { prefetchChapter } from "@/lib/mangadex";

const SessionControls = ({ dataInfoComic, dataChapterComic }: any) => {
  const params = useParams();
  const router = useRouter();
  const [currentId, setCurrentId] = useState(params?.id as string);
  const chapterList = dataInfoComic?.chapters?.[0]?.server_data;
  const chapters = useMemo(() => chapterList ?? [], [chapterList]);
  const currentIndex = chapters.findIndex(
    (item: any) => item?.chapter_api_data?.split("/").pop() === params?.id
  );

  useEffect(() => {
    setCurrentId(params?.id as string);
  }, [params?.id]);

  useEffect(() => {
    if (currentIndex < 0 || chapters.length < 2) return;

    const adjacentChapters = [chapters[currentIndex - 1], chapters[currentIndex + 1]]
      .filter(Boolean)
      .map((chapter: any) => chapter?.chapter_api_data?.split("/").pop())
      .filter((id: string | undefined): id is string => Boolean(id));
    const timer = window.setTimeout(() => {
      void Promise.all(adjacentChapters.map(prefetchChapter)).catch((error) => {
        console.warn("Unable to prefetch adjacent chapters:", error);
      });
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [chapters, currentIndex]);

  const optionsSelect = [
    ...chapters?.map((item: any) => {
      return {
        value: item?.chapter_api_data?.split("/").pop(),
        label: `Chương ${item?.chapter_name ?? "Không xác định"}`,
      };
    }),
  ];

  const handlePrevChapter = () => {
    const index = chapters?.findIndex(
      (item: any) => item?.chapter_api_data?.split("/").pop() === currentId
    );
    if (index > 0) {
      router.push(
        `/dang-xem/${params?.slug}/${chapters[index - 1]?.chapter_api_data
          ?.split("/")
          .pop()}`
      );
      setCurrentId(chapters[index - 1]?.chapter_api_data?.split("/").pop());
    }
  };

  const handleNextChapter = () => {
    const index = chapters?.findIndex(
      (item: any) => item?.chapter_api_data?.split("/").pop() === currentId
    );
    if (index < chapters.length - 1) {
      router.push(
        `/dang-xem/${params?.slug}/${chapters[index + 1]?.chapter_api_data
          ?.split("/")
          .pop()}`
      );
      setCurrentId(chapters[index + 1]?.chapter_api_data?.split("/").pop());
    }
  };

  const handleChangeChapter = (id: string) => {
    router.push(`/dang-xem/${params?.slug}/${id}`);
    setCurrentId(id);
  };

  return (
    <div
      className={`
          flex items-center justify-center mt-8 flex-col gap-2
          transition-all shadow-md duration-300 lg:top-0
          rounded-lg bg-gray-100 p-4 lg:sticky left-0 right-0 lg:z-50
       `}
    >
      <Typography.Title level={4} style={{ color: "#13c2c2" }}>
        {dataInfoComic?.name ?? "không xác định"} -{" Chương "}
        {dataChapterComic?.chapter_name ?? "không xác định"}
      </Typography.Title>

      <div className="flex gap-2 flex-wrap items-center justify-center">
        <Button
          onClick={handlePrevChapter}
          disabled={
            currentIndex <= 0
          }
          color="cyan"
          variant="solid"
          icon={<LeftOutlined />}
        >
          Chương trước
        </Button>

        <Button
          onClick={handleNextChapter}
          disabled={
            currentIndex < 0 || currentIndex >= chapters.length - 1
          }
          color="cyan"
          variant="solid"
          icon={<RightOutlined />}
          iconPosition="end"
        >
          Chương tiếp
        </Button>
        <Select
          value={params?.id as string}
          onChange={handleChangeChapter}
          options={optionsSelect}
          disabled={chapters.length === 0}
        />
      </div>
    </div>
  );
};

export default SessionControls;
