import Link from "next/link";
import { Col, Row, Card, Statistic, Button, Empty } from "antd";
import {
  CommentOutlined,
  ExceptionOutlined,
  NotificationOutlined,
  UserOutlined,
  ArrowRightOutlined,
  CrownOutlined,
} from "@ant-design/icons";
import {
  fetchAllUsers,
  fetchAllComments,
  fetchAllNotifications,
  fetchAllFeedbacks,
  getAllVipLevelForAdmin,
} from "@/lib/actions/admin";

export default async function Page() {
  const [usersResponse, commentsResponse, notificationsResponse, feedbacksResponse, vipLevelsResponse] =
    await Promise.all([
      fetchAllUsers(),
      fetchAllComments(),
      fetchAllNotifications(),
      fetchAllFeedbacks(),
      getAllVipLevelForAdmin(),
    ]);

  const users = usersResponse?.data?.users ?? [];
  const comments = commentsResponse?.data?.comments ?? [];
  const notifications = notificationsResponse?.data?.notifications ?? [];
  const feedbacks = feedbacksResponse?.data?.feedbacks ?? [];
  const vipLevels = vipLevelsResponse?.data?.items ?? [];

  const adminCount = users.filter((user: any) => user.role === "admin").length;
  const spamCount = comments.filter((comment: any) => comment.is_spam).length;

  const stats = [
    { label: "Người dùng", value: users.length, icon: <UserOutlined />, color: "#1677ff", href: "/bang-dieu-khien/quan-ly-nguoi-dung" },
    { label: "Bình luận", value: comments.length, icon: <CommentOutlined />, color: "#13c2c2", href: "/bang-dieu-khien/quan-ly-binh-luan" },
    { label: "Thông báo", value: notifications.length, icon: <NotificationOutlined />, color: "#722ed1", href: "/bang-dieu-khien/quan-ly-thong-bao" },
    { label: "Phản hồi", value: feedbacks.length, icon: <ExceptionOutlined />, color: "#fa8c16", href: "/bang-dieu-khien/quan-ly-phan-hoi" },
  ];

  const recentComments = comments.slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-sm text-slate-500">Bảng điều khiển quản trị</p>
          <h1 className="text-2xl font-bold text-slate-900">Tổng quan hệ thống</h1>
        </div>
        <Link href="/">
          <Button>Về trang người dùng</Button>
        </Link>
      </div>

      <Row gutter={[16, 16]}>
        {stats.map((stat) => (
          <Col key={stat.label} xs={24} sm={12} xl={6}>
            <Link href={stat.href} className="block">
              <Card hoverable className="h-full shadow-sm">
                <div className="flex items-start justify-between">
                  <Statistic
                    title={stat.label}
                    value={stat.value}
                    valueStyle={{ color: stat.color, fontWeight: 700 }} />
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-xl text-white"
                    style={{ backgroundColor: stat.color }}>
                    {stat.icon}
                  </span>
                </div>
              </Card>
            </Link>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            title="Bình luận mới nhất"
            extra={<Link href="/bang-dieu-khien/quan-ly-binh-luan"><Button type="link" size="small">Xem tất cả <ArrowRightOutlined /></Button></Link>}
            className="h-full shadow-sm">
            {recentComments.length ? (
              <div className="divide-y divide-slate-100">
                {recentComments.map((comment: any) => (
                  <div key={comment.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-50 text-cyan-600">
                      <CommentOutlined />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-slate-800">{comment.name || "Người dùng"}</span>
                        {comment.is_spam ? <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-600">Spam</span> : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{comment.content}</p>
                      <p className="mt-1 text-xs text-slate-400">{comment.comic_name || comment.comic_slug || "Không xác định truyện"}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : <Empty description="Chưa có bình luận" />}
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Trạng thái nhanh" className="h-full shadow-sm">
            <div className="flex flex-col gap-4">
              <div className="rounded-lg bg-blue-50 p-4">
                <div className="text-sm text-blue-600">Quản trị viên</div>
                <div className="mt-1 text-2xl font-bold text-blue-700">{adminCount}</div>
              </div>
              <div className="rounded-lg bg-red-50 p-4">
                <div className="text-sm text-red-600">Bình luận bị đánh dấu spam</div>
                <div className="mt-1 text-2xl font-bold text-red-700">{spamCount}</div>
              </div>
              <div className="rounded-lg bg-amber-50 p-4">
                <div className="flex items-center gap-2 text-sm text-amber-700"><CrownOutlined /> Cấp VIP đang cấu hình</div>
                <div className="mt-1 text-2xl font-bold text-amber-800">{vipLevels.length}</div>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
