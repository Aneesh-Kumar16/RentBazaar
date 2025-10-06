import React from 'react';
import Card from '../components/UI/Card';

const Analytics = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics & Insights</h1>
        <p className="mt-1 text-sm text-gray-500">
          Platform analytics and performance metrics
        </p>
      </div>
      
      <Card>
        <Card.Content className="p-6">
          <p className="text-gray-500">Analytics dashboard coming soon...</p>
        </Card.Content>
      </Card>
    </div>
  );
};

export default Analytics;
