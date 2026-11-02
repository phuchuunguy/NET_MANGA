import SideBar from "@/components/admin/SideBar";
import Layout from "@/components/layout/Layout";
import { Col, Row } from "antd";

const DashBoard = ({ children }: { children: React.ReactNode }) => {
  return (
    <Layout>
      <Row gutter={[24, 24]}>
        <Col xs={24} md={7} lg={5} xl={4}>
          <div className="md:sticky md:top-24">
            <SideBar />
          </div>
        </Col>
        <Col xs={24} md={17} lg={19} xl={20}>
          {children}
        </Col>
      </Row>
    </Layout>
  );
};

export default DashBoard;
