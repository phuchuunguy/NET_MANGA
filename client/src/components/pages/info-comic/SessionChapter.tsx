"use client";

import { useMemo, useState } from "react";
import { ReadOutlined } from "@ant-design/icons";
import { Divider, Empty, Input, Pagination, Skeleton } from "antd";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import ChapterList from "./ChapterList";

const quantity = 24;
const EMPTY_CHAPTERS: any[] = [];

const SessionChapter = ({ data, loading = false }: any) => {
  const chapterList = data?.chapters?.[0]?.server_data;
  const chaptersData = useMemo(
    () => chapterList ?? EMPTY_CHAPTERS,
    [chapterList]
  );
  const [chapters, setChapters] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const params = useParams();

  useEffect(() => {
    setChapters(chaptersData.slice(0, quantity));
    setCurrentPage(1);
  }, [chaptersData]);

  const handlePagination = (page: number) => {
    setCurrentPage(page);
    setChapters(
      chaptersData.slice(page * quantity - quantity, page * quantity)
    );
  };

  const handleSearchChapter = (value: string) => {
    if (value?.trim() === "") {
      setChapters(chaptersData?.slice(0, quantity));
    } else {
      const searchChapter = chaptersData?.filter((item: any) =>
        item?.chapter_name.toLowerCase().includes(value.toLowerCase())
      );
      setChapters(searchChapter);
    }
  };

  return (
    <div className="flex flex-col gap-4 mt-8">
      <Divider orientation="center">
        <ReadOutlined className="mr-2" />
        Danh sách chương
      </Divider>
      {loading ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : chaptersData.length > 0 ? (
        <>
          <Input
            onChange={(e) => handleSearchChapter(e.target.value)}
            allowClear
            placeholder="Tìm kiếm chương ..."
          />
          {chapters?.length === 0 ? (
            <Empty description="Oops! Không tìm thấy chương nào, chắc tác giả đi chơi rồi! 😭" />
          ) : (
            <ChapterList chapters={chapters} slug={params?.slug as string} />
          )}

          {chaptersData?.length > quantity && chapters?.length > 0 && (
            <Pagination
              style={{ marginTop: "16px" }}
              onChange={(page) => handlePagination(page)}
              align="center"
              current={currentPage}
              showSizeChanger={false}
              total={data?.chapters?.[0]?.server_data.length}
              pageSize={quantity}
            />
          )}
        </>
      ) : (
        <Empty description="Không có dữ liệu" />
      )}
    </div>
  );
};

export default SessionChapter;
